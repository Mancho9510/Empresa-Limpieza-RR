import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { PedidoSchema, ActualizarEstadoSchema } from '@/lib/validators/schemas'
import { ADMIN_EMAIL } from '@/lib/config/brand'
import { classifyClient } from '@/lib/constants/orders'
import { sanitizePostgrestSearch } from '@/lib/utils/format'
import { Resend } from 'resend'
import { generateClientEmailHtml, generateAdminEmailHtml } from '@/lib/emails/InvoiceEmail'
import { NextRequest } from 'next/server'
import { orderRateLimit } from '@/lib/ratelimit'

/**
 * GET /api/pedidos
 * Admin: lista todos los pedidos (con filtros sanitizados).
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    const supabase = createAdminClient()
    const { searchParams } = request.nextUrl

    const archivado = searchParams.get('archivado') === 'true'

    let query = supabase
      .from('pedidos')
      .select('*')
      .eq('archivado', archivado)
      .order('fecha', { ascending: false })

    const estadoPago = searchParams.get('estado_pago')
    if (estadoPago) query = query.eq('estado_pago', estadoPago)

    const estadoEnvio = searchParams.get('estado_envio')
    if (estadoEnvio) query = query.eq('estado_envio', estadoEnvio)

    const desde = searchParams.get('desde')
    const hasta = searchParams.get('hasta')
    if (desde) query = query.gte('fecha', desde)
    if (hasta) query = query.lte('fecha', `${hasta}T23:59:59`)

    const rawSearch = searchParams.get('q')
    if (rawSearch) {
      const search = sanitizePostgrestSearch(rawSearch)
      if (search) {
        query = query.or(
          `nombre.ilike.%${search}%,telefono.ilike.%${search}%,barrio.ilike.%${search}%`
        )
      }
    }

    const { data, error } = await query
    if (error) throw error

    return Response.json({ ok: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * POST /api/pedidos
 * Público: crear nuevo pedido desde la tienda (con recálculo de precios/cupones en servidor).
 * Admin: acciones especiales (actualizar_estado, archivar_pedido, recuperar_pedido, cancelar_pedido).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const accion = body.accion

    // ─── Acciones admin ─────────────────────────────────────
    if (accion) {
      await requireAdmin()
      const supabase = createAdminClient()

      switch (accion) {
        case 'actualizar_estado': {
          const parsed = ActualizarEstadoSchema.safeParse(body)
          if (!parsed.success) {
            return Response.json({ ok: false, error: 'Datos inválidos' }, { status: 400 })
          }
          const { error } = await supabase
            .from('pedidos')
            .update({ [parsed.data.campo]: parsed.data.valor })
            .eq('id', parsed.data.id)
          if (error) throw error
          return Response.json({ ok: true })
        }

        case 'archivar_pedido': {
          const { error } = await supabase
            .from('pedidos')
            .update({ archivado: true })
            .eq('id', body.id)
          if (error) throw error
          return Response.json({ ok: true })
        }

        case 'recuperar_pedido': {
          const { error } = await supabase
            .from('pedidos')
            .update({ archivado: false })
            .eq('id', body.id)
          if (error) throw error
          return Response.json({ ok: true })
        }

        case 'cancelar_pedido': {
          const { error } = await supabase
            .from('pedidos')
            .update({ estado_pago: 'CANCELADO', estado_envio: 'Cancelado' })
            .eq('id', body.id)
          if (error) throw error
          return Response.json({ ok: true })
        }

        default:
          return Response.json({ ok: false, error: 'Acción no reconocida' }, { status: 400 })
      }
    }

    // ─── Nuevo pedido (público) ──────────────────────────────
    const ip = request.headers.get('x-forwarded-for') ?? '127.0.0.1'
    if (orderRateLimit) {
      try {
        const { success } = await orderRateLimit.limit(ip)
        if (!success) {
          return Response.json(
            { ok: false, error: 'Has superado el límite de pedidos. Intenta más tarde.' },
            { status: 429 }
          )
        }
      } catch (rlError) {
        console.warn('Error en rate limit (posiblemente falta config Upstash). Ignorando.', rlError)
      }
    }

    const parsed = PedidoSchema.safeParse(body)
    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos del pedido inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const adminSupa = createAdminClient()

    // ─── Recalcular precios y congelar costos desde BD ──────
    let enrichedProducts = parsed.data.productos_json.map((p) => ({
      ...p,
      costo: 0,
    }))
    let serverSubtotal = 0

    if (enrichedProducts.length > 0) {
      const ids = enrichedProducts
        .map((p) => p.id)
        .filter((id) => id && !id.startsWith('DUMMY'))

      if (ids.length > 0) {
        const { data: dbProds } = await adminSupa
          .from('productos')
          .select('id, nombre, precio, costo, tamano')
          .in('id', ids)

        const prodMap = new Map(dbProds?.map((p) => [String(p.id), p]))

        enrichedProducts = enrichedProducts.map((p) => {
          const dbProd = prodMap.get(String(p.id))
          const precioReal = dbProd ? Number(dbProd.precio) : Number(p.precio)
          const costoReal = dbProd ? Number(dbProd.costo || 0) : 0
          serverSubtotal += precioReal * Number(p.qty)
          return {
            ...p,
            nombre: dbProd?.nombre || p.nombre,
            tamano: dbProd?.tamano || p.tamano || '',
            precio: precioReal,
            costo: costoReal,
          }
        })
      } else {
        serverSubtotal = enrichedProducts.reduce(
          (acc, p) => acc + Number(p.precio) * Number(p.qty),
          0
        )
      }
    } else {
      serverSubtotal = parsed.data.subtotal
    }

    // ─── Validar cupón en servidor ──────────────────────────
    let serverDiscount = 0
    let appliedCoupon: { codigo: string; tipo: string; valor: number; usos_actuales: number | null } | null = null
    const rawCoupon = parsed.data.cupon?.trim().toUpperCase()

    if (rawCoupon) {
      const { data: dbCoupon } = await adminSupa
        .from('cupones')
        .select('codigo, tipo, valor, usos_maximos, usos_actuales, vencimiento, activo')
        .eq('codigo', rawCoupon)
        .eq('activo', true)
        .single()

      if (dbCoupon) {
        const notExpired = !dbCoupon.vencimiento || new Date(dbCoupon.vencimiento) >= new Date()
        const hasUsesLeft =
          dbCoupon.usos_maximos == null ||
          (dbCoupon.usos_actuales || 0) < dbCoupon.usos_maximos

        if (notExpired && hasUsesLeft) {
          appliedCoupon = dbCoupon
          if (dbCoupon.tipo === 'PORCENTAJE') {
            serverDiscount = Math.round(serverSubtotal * (Number(dbCoupon.valor) / 100))
          } else {
            serverDiscount = Math.min(serverSubtotal, Number(dbCoupon.valor))
          }
        }
      }
    }

    const costoEnvio = Number(parsed.data.costo_envio || 0)
    const serverTotal = Math.max(0, serverSubtotal - serverDiscount + costoEnvio)

    const { correo, ...dbData } = parsed.data

    const orderData = {
      ...dbData,
      cupon: appliedCoupon ? appliedCoupon.codigo : '',
      descuento: serverDiscount,
      subtotal: serverSubtotal,
      total: serverTotal,
      productos_json: enrichedProducts,
      fecha: new Date().toISOString(),
    }

    const { data, error } = await adminSupa
      .from('pedidos')
      .insert(orderData)
      .select('id')
      .single()

    if (error) {
      console.error('SUPABASE ERROR:', error)
      throw error
    }

    // ─── Contabilizar uso de cupón ──────────────────────────
    if (appliedCoupon) {
      try {
        const { error: couponRpcError } = await adminSupa.rpc('increment_coupon_usage', {
          coupon_code: appliedCoupon.codigo,
        })
        if (couponRpcError) {
          await adminSupa
            .from('cupones')
            .update({ usos_actuales: (appliedCoupon.usos_actuales || 0) + 1 })
            .eq('codigo', appliedCoupon.codigo)
        }
      } catch (couponErr) {
        console.error('Error incrementing coupon usage:', couponErr)
      }
    }

    // ─── Upsert cliente ─────────────────────────────────────
    try {
      const { data: existingClient } = await adminSupa
        .from('clientes')
        .select('id, total_pedidos, total_gastado')
        .eq('telefono', parsed.data.telefono)
        .single()

      if (existingClient) {
        const nextPedidos = (existingClient.total_pedidos || 0) + 1
        const nextGastado = Number(existingClient.total_gastado || 0) + serverTotal
        await adminSupa
          .from('clientes')
          .update({
            nombre: parsed.data.nombre,
            ciudad: parsed.data.ciudad,
            barrio: parsed.data.barrio,
            direccion: parsed.data.direccion,
            ultima_compra: new Date().toISOString(),
            total_pedidos: nextPedidos,
            total_gastado: nextGastado,
            tipo: classifyClient(nextPedidos, nextGastado),
          })
          .eq('id', existingClient.id)
      } else {
        await adminSupa.from('clientes').insert({
          nombre: parsed.data.nombre,
          telefono: parsed.data.telefono,
          ciudad: parsed.data.ciudad,
          barrio: parsed.data.barrio,
          direccion: parsed.data.direccion,
          primera_compra: new Date().toISOString(),
          ultima_compra: new Date().toISOString(),
          total_pedidos: 1,
          total_gastado: serverTotal,
          tipo: classifyClient(1, serverTotal),
        })
      }
    } catch (clientErr) {
      console.error('Error upserting client:', clientErr)
    }

    // ─── Actualizar stock de forma segura ───────────────────
    try {
      if (enrichedProducts.length > 0) {
        for (const item of enrichedProducts) {
          if (!item.id || item.id.startsWith('DUMMY')) continue
          const { error: rpcError } = await adminSupa.rpc('decrement_stock', {
            product_id: item.id,
            qty: item.qty,
          })

          if (rpcError) {
            const { data: prodRow } = await adminSupa
              .from('productos')
              .select('stock')
              .eq('id', item.id)
              .single()

            if (prodRow && prodRow.stock !== null && prodRow.stock !== undefined) {
              const nextStock = Math.max(0, Number(prodRow.stock) - Number(item.qty))
              await adminSupa
                .from('productos')
                .update({ stock: nextStock })
                .eq('id', item.id)
            }
          }
        }
      }
    } catch (stockErr) {
      console.error('Error updating stock:', stockErr)
    }

    // ─── Enviar Correos (Resend) ────────────────────────────
    try {
      if (process.env.RESEND_API_KEY) {
        const resend = new Resend(process.env.RESEND_API_KEY)
        const adminHtml = generateAdminEmailHtml({ ...orderData, id: data?.id })
        const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'

        await resend.emails.send({
          from: `Limpieza RR <${FROM_EMAIL}>`,
          to: ADMIN_EMAIL,
          subject: `🔔 Nuevo Pedido LRR-${String(data?.id).padStart(5, '0')} — ${orderData.nombre}`,
          html: adminHtml,
        })

        if (correo && correo.includes('@')) {
          const clientHtml = generateClientEmailHtml({ ...orderData, id: data?.id, correo })
          await resend.emails.send({
            from: `Limpieza RR <${FROM_EMAIL}>`,
            to: correo,
            subject: `✅ Tu pedido LRR-${String(data?.id).padStart(5, '0')} fue confirmado — Limpieza RR`,
            html: clientHtml,
          })
        }
      }
    } catch (emailErr) {
      console.error('Error enviando emails con Resend:', emailErr)
    }

    return Response.json({
      ok: true,
      id: data?.id,
      pedido: { ...orderData, correo, id: data?.id },
    })
  } catch (err: unknown) {
    console.error('TRYCATCH ERROR:', err)
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
