export type WhatsAppProviderMode = 'evolution' | 'meta_cloud' | 'assisted'

export type WhatsAppConnectionStatus =
  | 'connected'
  | 'connecting'
  | 'disconnected'
  | 'unconfigured'
  | 'assisted'

export interface WhatsAppConfigRow {
  id: number
  provider: WhatsAppProviderMode
  evolution_url: string
  evolution_api_key: string
  evolution_instance: string
  meta_phone_number_id: string
  meta_access_token: string
  meta_waba_id: string
  meta_verify_token: string
  webhook_secret: string
  auto_notify_enabled: boolean
  updated_at?: string
}

export interface WhatsAppConfigPublic {
  provider: WhatsAppProviderMode
  evolution_url: string
  evolution_instance: string
  hasEvolutionKey: boolean
  meta_phone_number_id: string
  meta_waba_id: string
  meta_verify_token: string
  hasMetaToken: boolean
  hasWebhookSecret: boolean
  auto_notify_enabled: boolean
  updated_at?: string
}

export interface WhatsAppGroupRow {
  id: number
  name: string
  slug: string
  jid: string
  purpose: string
  description: string
  active: boolean
  created_at?: string
}

export interface WhatsAppTemplateRow {
  id: number
  slug: string
  name: string
  event_key: string
  target_type: 'client' | 'group'
  target_group_slug: string
  body: string
  auto_send: boolean
  active: boolean
  updated_at?: string
}

export interface WhatsAppMessageRow {
  id: number
  direction: 'outbound' | 'inbound'
  target_type: 'client' | 'group'
  recipient_jid: string
  recipient_name: string
  message_text: string
  template_slug: string
  provider: string
  status: string
  external_id: string
  error_message: string
  order_id: number | null
  created_at: string
}

export interface RemoteWhatsAppGroup {
  jid: string
  name: string
  participantsCount: number
}

export interface SendMessageResult {
  ok: boolean
  mode: WhatsAppProviderMode
  externalId?: string
  waUrl?: string | null
  error?: string
}

export interface WhatsAppProviderAdapter {
  getStatus: () => Promise<{ status: WhatsAppConnectionStatus; detail: string }>
  connectQr: (options?: { phoneNumber?: string; resetFirst?: boolean }) => Promise<{
    ok: boolean
    qrBase64?: string
    pairingCode?: string
    status?: WhatsAppConnectionStatus
    message?: string
  }>
  disconnect: () => Promise<{ ok: boolean; message?: string }>
  sendText: (target: string, text: string) => Promise<SendMessageResult>
  fetchGroups: () => Promise<{
    ok: boolean
    groups: RemoteWhatsAppGroup[]
    message?: string
  }>
}
