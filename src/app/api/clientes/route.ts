import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { CLIENT_TIERS } from '@/lib/constants/orders'
import { sanitizePostgrestSearch } from '@/lib/utils/format'
import { NextRequest } from 'next/server'
import { z } from 'zod'

const UpdateClienteSchema = z.object({
  id: z.number().int().positive(),
  nombre: z.string().min(1).max(200).optional(),
  ciudad: z.string().max(100).optional(),
  barrio: z.string().max(200).optional(),
  direccion: z.string().max(500).optional(),
  notas: z.string().max(2000).optional(),
  tipo: z.enum(CLIENT_TIERS).optional(),
})

/**
 * GET /api/clientes
 * Admin: listar clientes con búsqueda sanitizada, o detalle con historial de pedidos.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    const supabase = createAdminClient()
    const { searchParams } = request.nextUrl

    const withOrders = searchParams.get('with_orders') === 'true'
    const telefono = searchParams.get('telefono')?.trim()

    if (withOrders && telefono) {
      const [{ data: cliente, error: clientError }, { data: pedidos, error: ordersError }] =
        await Promise.all([
          supabase.from('clientes').select('*').eq('telefono', telefono).maybeSingle(),
          supabase
            .from('pedidos')
            .select('*')
            .eq('telefono', telefono)
            .order('fecha', { ascending: false }),
        ])

      if (clientError) throw clientError
      if (ordersError) throw ordersError

      return Response.json({
        ok: true,
        data: cliente,
        pedidos: pedidos || [],
      })
    }

    let query = supabase
      .from('clientes')
      .select('*')
      .order('ultima_compra', { ascending: false })

    const tipo = searchParams.get('tipo')
    if (tipo) query = query.eq('tipo', tipo)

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
 * PATCH /api/clientes
 * Admin: actualizar datos y notas internas de un cliente.
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = UpdateClienteSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { id, ...fields } = parsed.data
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('clientes')
      .update(fields)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return Response.json({ ok: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
