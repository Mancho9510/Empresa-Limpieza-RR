import { createAdminClient } from '@/lib/supabase/admin'
import { NextRequest } from 'next/server'

/**
 * GET /api/pedidos/tracking?telefono=XYZ
 * Público: Permite al cliente buscar sus propios pedidos por teléfono
 * devolviendo exclusivamente campos no sensibles.
 */
export async function GET(request: NextRequest) {
  try {
    const telefonoRaw = request.nextUrl.searchParams.get('telefono')
    if (!telefonoRaw) {
      return Response.json({ ok: false, error: 'Se requiere teléfono' }, { status: 400 })
    }

    const telefono = telefonoRaw.replace(/[^0-9]/g, '')
    if (telefono.length < 7 || telefono.length > 15) {
      return Response.json({ ok: false, error: 'Teléfono inválido (mínimo 7 dígitos)' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const tSpace =
      telefono.length === 10
        ? `${telefono.slice(0, 3)} ${telefono.slice(3, 6)} ${telefono.slice(6)}`
        : telefono

    const { data, error } = await supabase
      .from('pedidos')
      .select('id, fecha, total, pago, estado_pago, estado_envio, productos_json')
      .or(`telefono.eq.${telefono},telefono.eq.${tSpace}`)
      .eq('archivado', false)
      .order('fecha', { ascending: false })
      .limit(10)

    if (error) throw error

    return Response.json({ ok: true, data: data || [] })
  } catch (err) {
    console.error('Error fetching tracking:', err)
    return Response.json({ ok: false, error: 'Error del servidor' }, { status: 500 })
  }
}
