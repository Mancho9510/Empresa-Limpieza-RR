import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { buildWhatsAppUrl, normalizeWhatsAppPhone } from '@/lib/config/brand'
import { createEvolutionProvider } from './providers/evolution'
import { createMetaProvider } from './providers/meta'
import {
  buildOrderTemplateVars,
  DEFAULT_WHATSAPP_GROUPS,
  DEFAULT_WHATSAPP_TEMPLATES,
  renderWhatsAppTemplate,
} from './templates'
import type {
  SendMessageResult,
  WhatsAppConfigPublic,
  WhatsAppConfigRow,
  WhatsAppProviderAdapter,
  WhatsAppProviderMode,
} from './types'

export function isTableMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as { code?: string; message?: string }
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    Boolean(err.message && err.message.includes('does not exist'))
  )
}

function defaultRawConfig(): WhatsAppConfigRow {
  return {
    id: 1,
    provider: 'evolution',
    evolution_url: process.env.EVOLUTION_API_URL || '',
    evolution_api_key: process.env.EVOLUTION_API_KEY || '',
    evolution_instance: process.env.EVOLUTION_INSTANCE || 'limpiezarr',
    meta_phone_number_id: process.env.META_WA_PHONE_ID || '',
    meta_access_token: process.env.META_WA_TOKEN || '',
    meta_waba_id: process.env.META_WA_WABA_ID || '',
    meta_verify_token: process.env.META_WA_VERIFY_TOKEN || '',
    webhook_secret: process.env.WHATSAPP_WEBHOOK_SECRET || '',
    auto_notify_enabled: false,
  }
}

export async function getWhatsAppConfigRaw(): Promise<{
  config: WhatsAppConfigRow
  tableMissing: boolean
}> {
  const fallback = defaultRawConfig()
  try {
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_config')
      .select('*')
      .eq('id', 1)
      .maybeSingle()

    if (error) {
      if (isTableMissingError(error)) {
        return { config: fallback, tableMissing: true }
      }
      throw error
    }

    if (!data) {
      return { config: fallback, tableMissing: false }
    }

    return {
      config: {
        id: 1,
        provider: (data.provider as WhatsAppProviderMode) || 'evolution',
        evolution_url: data.evolution_url || fallback.evolution_url,
        evolution_api_key: data.evolution_api_key || fallback.evolution_api_key,
        evolution_instance: data.evolution_instance || fallback.evolution_instance,
        meta_phone_number_id: data.meta_phone_number_id || fallback.meta_phone_number_id,
        meta_access_token: data.meta_access_token || fallback.meta_access_token,
        meta_waba_id: data.meta_waba_id || fallback.meta_waba_id,
        meta_verify_token: data.meta_verify_token || fallback.meta_verify_token,
        webhook_secret: data.webhook_secret || fallback.webhook_secret,
        auto_notify_enabled: Boolean(data.auto_notify_enabled),
        updated_at: data.updated_at,
      },
      tableMissing: false,
    }
  } catch (err) {
    if (isTableMissingError(err)) {
      return { config: fallback, tableMissing: true }
    }
    throw err
  }
}

export function toPublicConfig(raw: WhatsAppConfigRow): WhatsAppConfigPublic {
  return {
    provider: raw.provider,
    evolution_url: raw.evolution_url,
    evolution_instance: raw.evolution_instance,
    hasEvolutionKey: Boolean(raw.evolution_api_key),
    meta_phone_number_id: raw.meta_phone_number_id,
    meta_waba_id: raw.meta_waba_id,
    meta_verify_token: raw.meta_verify_token,
    hasMetaToken: Boolean(raw.meta_access_token),
    hasWebhookSecret: Boolean(raw.webhook_secret),
    auto_notify_enabled: raw.auto_notify_enabled,
    updated_at: raw.updated_at,
  }
}

export function getProviderAdapter(config: WhatsAppConfigRow): WhatsAppProviderAdapter | null {
  if (config.provider === 'evolution') {
    return createEvolutionProvider(config)
  }
  if (config.provider === 'meta_cloud') {
    return createMetaProvider(config)
  }
  return null
}

function hasActiveProviderCredentials(config: WhatsAppConfigRow): boolean {
  if (config.provider === 'evolution') {
    return Boolean(config.evolution_url.trim() && config.evolution_api_key.trim())
  }
  if (config.provider === 'meta_cloud') {
    return Boolean(config.meta_phone_number_id.trim() && config.meta_access_token.trim())
  }
  return false
}

async function logWhatsAppMessage(entry: {
  direction: 'outbound' | 'inbound'
  target_type: 'client' | 'group'
  recipient_jid: string
  recipient_name: string
  message_text: string
  template_slug: string
  provider: string
  status: string
  external_id?: string
  error_message?: string
  order_id?: number | null
}) {
  try {
    const supabase = createAdminClient()
    await supabase.from('whatsapp_messages').insert({
      direction: entry.direction,
      target_type: entry.target_type,
      recipient_jid: entry.recipient_jid,
      recipient_name: entry.recipient_name,
      message_text: entry.message_text,
      template_slug: entry.template_slug,
      provider: entry.provider,
      status: entry.status,
      external_id: entry.external_id || '',
      error_message: entry.error_message || '',
      order_id: entry.order_id ?? null,
    })
  } catch {
    /* ignore log failures (e.g., table not migrated yet) */
  }
}

export async function sendWhatsAppMessage(params: {
  targetType: 'client' | 'group'
  recipient: string
  recipientName?: string
  text: string
  templateSlug?: string
  orderId?: number | null
}): Promise<SendMessageResult> {
  const { config } = await getWhatsAppConfigRaw()
  const recipientJid =
    params.targetType === 'group'
      ? params.recipient.trim()
      : normalizeWhatsAppPhone(params.recipient)

  const adapter = getProviderAdapter(config)
  const canSendDirectly = Boolean(adapter && hasActiveProviderCredentials(config))

  if (!canSendDirectly || !adapter) {
    const waUrl =
      params.targetType === 'client'
        ? buildWhatsAppUrl(params.recipient, params.text)
        : null

    await logWhatsAppMessage({
      direction: 'outbound',
      target_type: params.targetType,
      recipient_jid: recipientJid,
      recipient_name: params.recipientName || recipientJid,
      message_text: params.text,
      template_slug: params.templateSlug || '',
      provider: 'assisted',
      status: 'assisted',
      order_id: params.orderId ?? null,
    })

    return {
      ok: true,
      mode: 'assisted',
      waUrl,
    }
  }

  const sendResult = await adapter.sendText(recipientJid, params.text)

  await logWhatsAppMessage({
    direction: 'outbound',
    target_type: params.targetType,
    recipient_jid: recipientJid,
    recipient_name: params.recipientName || recipientJid,
    message_text: params.text,
    template_slug: params.templateSlug || '',
    provider: config.provider,
    status: sendResult.ok ? 'sent' : 'failed',
    external_id: sendResult.externalId || '',
    error_message: sendResult.error || '',
    order_id: params.orderId ?? null,
  })

  return sendResult
}

export type OrderAutomationEvent =
  | 'order_created'
  | 'payment_confirmed'
  | 'order_preparing'
  | 'order_on_the_way'
  | 'order_delivered'

export async function triggerOrderWhatsAppAutomation(
  eventBase: OrderAutomationEvent,
  pedido: {
    id?: number
    nombre?: string
    telefono?: string
    total?: number
    direccion?: string
    casa?: string
    barrio?: string
    pago?: string
    estado_envio?: string
    productos?: string
    productos_json?: Array<{ nombre: string; qty: number; tamano?: string }>
  }
) {
  try {
    const { config, tableMissing } = await getWhatsAppConfigRaw()
    if (tableMissing || !config.auto_notify_enabled || !hasActiveProviderCredentials(config)) {
      return
    }

    const supabase = createAdminClient()
    const eventKeys = [`${eventBase}_client`, `${eventBase}_group`]

    const [{ data: templatesData }, { data: groupsData }] = await Promise.all([
      supabase
        .from('whatsapp_templates')
        .select('*')
        .in('event_key', eventKeys)
        .eq('active', true)
        .eq('auto_send', true),
      supabase.from('whatsapp_groups').select('*').eq('active', true),
    ])

    const templates = templatesData || DEFAULT_WHATSAPP_TEMPLATES.filter((t) => t.auto_send)
    const groups = groupsData || DEFAULT_WHATSAPP_GROUPS
    if (templates.length === 0) return

    const vars = buildOrderTemplateVars(pedido)

    for (const tpl of templates) {
      const rendered = renderWhatsAppTemplate(tpl.body, vars)

      if (tpl.target_type === 'client' && pedido.telefono) {
        await sendWhatsAppMessage({
          targetType: 'client',
          recipient: pedido.telefono,
          recipientName: pedido.nombre || pedido.telefono,
          text: rendered,
          templateSlug: tpl.slug,
          orderId: pedido.id ?? null,
        })
      } else if (tpl.target_type === 'group' && tpl.target_group_slug) {
        const group = groups.find(
          (g) => g.slug === tpl.target_group_slug && g.active && g.jid && g.jid.trim() !== ''
        )
        if (group) {
          await sendWhatsAppMessage({
            targetType: 'group',
            recipient: group.jid,
            recipientName: group.name,
            text: rendered,
            templateSlug: tpl.slug,
            orderId: pedido.id ?? null,
          })
        }
      }
    }
  } catch (err) {
    console.warn('WhatsApp automation error (non-blocking):', err)
  }
}
