import { createAdminClient } from '@/lib/supabase/admin'
import { parseOrderCode } from '@/lib/orders/pricing'
import { NextRequest } from 'next/server'

/**
 * GET /api/estado?telefono=XXX[&codigo=LRR-00042]
 * Público:
 * - Solo con teléfono: devuelve únicamente estado general (sin productos, total ni ID).
 * - Con teléfono + código de pedido: devuelve el detalle del pedido correspondiente.
 */
export async function GET(request: NextRequest) {
  try {
    const telefonoRaw = request.nextUrl.searchParams.get('telefono')
    const telefono = (telefonoRaw || '').replace(/[^0-9]/g, '')

    if (!telefono || !/^[0-9]{7,15}$/.test(telefono)) {
      return Response.json({ ok: false, error: 'Teléfono inválido' }, { status: 400 })
    }

    const tSpace =
      telefono.length === 10
        ? `${telefono.slice(0, 3)} ${telefono.slice(3, 6)} ${telefono.slice(6)}`
        : telefono

    const codigoRaw =
      request.nextUrl.searchParams.get('codigo') ||
      request.nextUrl.searchParams.get('pedido')

    const supabase = createAdminClient()

    if (codigoRaw && codigoRaw.trim()) {
      const orderId = parseOrderCode(codigoRaw)
      if (!orderId) {
        return Response.json(
          { ok: false, error: 'Número de pedido inválido (ej. LRR-00042 o 42)' },
          { status: 400 }
        )
      }

      const { data, error } = await supabase
        .from('pedidos')
        .select('id, fecha, productos, total, estado_pago, estado_envio')
        .eq('id', orderId)
        .or(`telefono.eq.${telefono},telefono.eq.${tSpace}`)
        .eq('archivado', false)
        .maybeSingle()

      if (error) throw error
      if (!data) {
        return Response.json({ ok: true, data: null, msg: 'No se encontró un pedido con esos datos' })
      }

      return Response.json({ ok: true, data })
    }

    // Sin segundo factor: devolver solo estado general (sin detalle de compra)
    const { data, error } = await supabase
      .from('pedidos')
      .select('fecha, estado_pago, estado_envio')
      .or(`telefono.eq.${telefono},telefono.eq.${tSpace}`)
      .eq('archivado', false)
      .order('fecha', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    if (!data) {
      return Response.json({ ok: true, data: null, msg: 'No se encontraron pedidos' })
    }

    return Response.json({
      ok: true,
      data: {
        fecha: data.fecha,
        estado_pago: data.estado_pago,
        estado_envio: data.estado_envio,
        requires_code: true,
      },
    })
  } catch (err) {
    console.error('Error estado:', err)
    return Response.json({ ok: false, error: 'Error del servidor' }, { status: 500 })
  }
}
