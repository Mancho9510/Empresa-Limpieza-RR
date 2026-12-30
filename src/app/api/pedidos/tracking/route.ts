import { createAdminClient } from '@/lib/supabase/admin'
import { parseOrderCode } from '@/lib/orders/pricing'
import { NextRequest } from 'next/server'

/**
 * GET /api/pedidos/tracking?telefono=XYZ&codigo=LRR-00042
 * Público (segundo factor ligero): requiere teléfono + número de pedido
 * para consultar el detalle sin exponer pedidos de terceros.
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

    const codigoRaw =
      request.nextUrl.searchParams.get('codigo') ||
      request.nextUrl.searchParams.get('pedido')
    const orderId = parseOrderCode(codigoRaw)

    if (!orderId) {
      return Response.json(
        {
          ok: false,
          error:
            'Ingresa también el número de tu pedido (ej. LRR-00042 o 42) para proteger tus datos.',
        },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const tSpace =
      telefono.length === 10
        ? `${telefono.slice(0, 3)} ${telefono.slice(3, 6)} ${telefono.slice(6)}`
        : telefono

    const { data, error } = await supabase
      .from('pedidos')
      .select('id, fecha, total, pago, estado_pago, estado_envio, productos_json')
      .eq('id', orderId)
      .or(`telefono.eq.${telefono},telefono.eq.${tSpace}`)
      .eq('archivado', false)
      .limit(1)

    if (error) throw error

    return Response.json({ ok: true, data: data || [] })
  } catch (err) {
    console.error('Error fetching tracking:', err)
    return Response.json({ ok: false, error: 'Error del servidor' }, { status: 500 })
  }
}
