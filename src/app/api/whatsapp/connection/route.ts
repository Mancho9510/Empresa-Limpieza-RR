import { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/session'
import { getProviderAdapter, getWhatsAppConfigRaw } from '@/lib/whatsapp/service'

const ConnectionActionSchema = z.object({
  action: z.enum(['connect', 'reset', 'disconnect', 'sync_groups']),
  phoneNumber: z.string().max(25).optional(),
})

/**
 * GET /api/whatsapp/connection
 * Admin: verifica estado de conexión en tiempo real del proveedor activo.
 */
export async function GET() {
  try {
    await requireAdmin()
    const { config, tableMissing } = await getWhatsAppConfigRaw()

    if (config.provider === 'assisted') {
      return Response.json({
        ok: true,
        provider: config.provider,
        status: 'assisted',
        detail: 'Modo Asistido activo (enlaces wa.me y registro en historial).',
        tableMissing,
      })
    }

    const adapter = getProviderAdapter(config)
    if (!adapter) {
      return Response.json({
        ok: true,
        provider: config.provider,
        status: 'unconfigured',
        detail: 'Proveedor sin configurar.',
        tableMissing,
      })
    }

    const state = await adapter.getStatus()
    return Response.json({
      ok: true,
      provider: config.provider,
      status: state.status,
      detail: state.detail,
      tableMissing,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * POST /api/whatsapp/connection
 * Admin: acciones de conexión (generar QR, desconectar, sincronizar grupos).
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = ConnectionActionSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json({ ok: false, error: 'Acción inválida' }, { status: 400 })
    }

    const { config } = await getWhatsAppConfigRaw()
    const adapter = getProviderAdapter(config)

    if (!adapter) {
      return Response.json(
        { ok: false, error: 'Cambia al conector QR (Evolution) o Meta Business para ejecutar esta acción.' },
        { status: 400 }
      )
    }

    if (parsed.data.action === 'connect' || parsed.data.action === 'reset') {
      const res = await adapter.connectQr({
        phoneNumber: parsed.data.phoneNumber,
        resetFirst: parsed.data.action === 'reset',
      })
      return Response.json(
        res.ok ? res : { ...res, error: res.message || 'No se pudo generar el QR' },
        { status: res.ok ? 200 : 400 }
      )
    }

    if (parsed.data.action === 'disconnect') {
      const res = await adapter.disconnect()
      return Response.json(
        res.ok ? res : { ...res, error: res.message || 'Error al desconectar' },
        { status: res.ok ? 200 : 400 }
      )
    }

    const res = await adapter.fetchGroups()
    return Response.json(
      res.ok ? res : { ...res, error: res.message || 'Error al sincronizar grupos' },
      { status: res.ok ? 200 : 400 }
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
