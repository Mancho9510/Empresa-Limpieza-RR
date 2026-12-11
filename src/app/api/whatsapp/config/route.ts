import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import {
  getWhatsAppConfigRaw,
  isTableMissingError,
  toPublicConfig,
} from '@/lib/whatsapp/service'

const UpdateConfigSchema = z.object({
  provider: z.enum(['evolution', 'meta_cloud', 'assisted']).optional(),
  evolution_url: z.string().max(500).optional(),
  evolution_api_key: z.string().max(500).optional(),
  evolution_instance: z.string().max(120).optional(),
  meta_phone_number_id: z.string().max(200).optional(),
  meta_access_token: z.string().max(1000).optional(),
  meta_waba_id: z.string().max(200).optional(),
  meta_verify_token: z.string().max(200).optional(),
  webhook_secret: z.string().max(200).optional(),
  auto_notify_enabled: z.boolean().optional(),
})

/**
 * GET /api/whatsapp/config
 * Admin: devuelve configuración pública (sin secretos completos).
 */
export async function GET() {
  try {
    await requireAdmin()
    const { config, tableMissing } = await getWhatsAppConfigRaw()
    return Response.json({
      ok: true,
      data: toPublicConfig(config),
      tableMissing,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * PATCH /api/whatsapp/config
 * Admin: actualiza configuración de conexión y automatizaciones.
 * Los campos secretos vacíos ('') no sobreescriben valores ya guardados.
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = UpdateConfigSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos de configuración inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { config: current, tableMissing } = await getWhatsAppConfigRaw()
    if (tableMissing) {
      return Response.json(
        {
          ok: false,
          error:
            'Falta ejecutar la migración 004_whatsapp_center.sql en Supabase para guardar la configuración.',
        },
        { status: 400 }
      )
    }

    const v = parsed.data
    const nextRow = {
      id: 1,
      provider: v.provider ?? current.provider,
      evolution_url:
        v.evolution_url !== undefined ? v.evolution_url.trim() : current.evolution_url,
      evolution_api_key:
        v.evolution_api_key && v.evolution_api_key.trim() !== ''
          ? v.evolution_api_key.trim()
          : current.evolution_api_key,
      evolution_instance:
        v.evolution_instance !== undefined
          ? v.evolution_instance.trim() || 'limpiezarr'
          : current.evolution_instance,
      meta_phone_number_id:
        v.meta_phone_number_id !== undefined
          ? v.meta_phone_number_id.trim()
          : current.meta_phone_number_id,
      meta_access_token:
        v.meta_access_token && v.meta_access_token.trim() !== ''
          ? v.meta_access_token.trim()
          : current.meta_access_token,
      meta_waba_id:
        v.meta_waba_id !== undefined ? v.meta_waba_id.trim() : current.meta_waba_id,
      meta_verify_token:
        v.meta_verify_token !== undefined
          ? v.meta_verify_token.trim()
          : current.meta_verify_token,
      webhook_secret:
        v.webhook_secret && v.webhook_secret.trim() !== ''
          ? v.webhook_secret.trim()
          : current.webhook_secret,
      auto_notify_enabled:
        v.auto_notify_enabled !== undefined
          ? v.auto_notify_enabled
          : current.auto_notify_enabled,
      updated_at: new Date().toISOString(),
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_config')
      .upsert(nextRow, { onConflict: 'id' })
      .select()
      .single()

    if (error) {
      if (isTableMissingError(error)) {
        return Response.json(
          { ok: false, error: 'Ejecuta primero la migración 004_whatsapp_center.sql.' },
          { status: 400 }
        )
      }
      throw error
    }

    return Response.json({
      ok: true,
      data: toPublicConfig(data),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
