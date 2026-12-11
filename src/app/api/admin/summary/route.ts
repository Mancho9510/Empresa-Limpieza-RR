import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'

/**
 * GET /api/admin/summary
 * Admin: resumen operativo para badges del sidebar y Centro de Acción diario.
 */
export async function GET() {
  try {
    const session = await requireAdmin()
    const supabase = createAdminClient()

    const [
      { data: pendingPaymentsData },
      { count: pedidosPorDespacharCount },
      { count: stockCriticoCount },
      { count: resenasOcultasCount },
      { count: cuponesActivosCount },
    ] = await Promise.all([
      supabase
        .from('pedidos')
        .select('id, fecha, nombre, telefono, pago, total, estado_pago, estado_envio, barrio, productos_json')
        .eq('archivado', false)
        .eq('estado_pago', 'PENDIENTE')
        .order('fecha', { ascending: false })
        .limit(50),
      supabase
        .from('pedidos')
        .select('id', { count: 'exact', head: true })
        .eq('archivado', false)
        .in('estado_envio', ['Recibido', 'En preparación'])
        .neq('estado_pago', 'CANCELADO'),
      supabase
        .from('productos')
        .select('id', { count: 'exact', head: true })
        .not('stock', 'is', null)
        .lte('stock', 5),
      supabase
        .from('calificaciones')
        .select('id', { count: 'exact', head: true })
        .eq('aprobado', false),
      supabase
        .from('cupones')
        .select('id', { count: 'exact', head: true })
        .eq('activo', true),
    ])

    const allPending = pendingPaymentsData || []

    return Response.json({
      ok: true,
      data: {
        role: session.role,
        userId: session.userId,
        counts: {
          pedidosPorValidarPago: allPending.length,
          pedidosPorDespachar: pedidosPorDespacharCount || 0,
          stockCritico: stockCriticoCount || 0,
          resenasOcultas: resenasOcultasCount || 0,
          cuponesActivos: cuponesActivosCount || 0,
        },
        pendingPayments: allPending.slice(0, 10),
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
