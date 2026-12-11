import 'server-only'
import { normalizeWhatsAppPhone } from '@/lib/config/brand'
import type {
  SendMessageResult,
  WhatsAppConfigRow,
  WhatsAppConnectionStatus,
  WhatsAppProviderAdapter,
} from '../types'

const GRAPH_VERSION = 'v21.0'

export function createMetaProvider(config: WhatsAppConfigRow): WhatsAppProviderAdapter {
  const phoneId = String(config.meta_phone_number_id || '').trim()
  const accessToken = String(config.meta_access_token || '').trim()
  const isConfigured = Boolean(phoneId && accessToken)

  return {
    async getStatus(): Promise<{ status: WhatsAppConnectionStatus; detail: string }> {
      if (!isConfigured) {
        return {
          status: 'unconfigured',
          detail: 'Falta Phone Number ID o Access Token de Meta Business.',
        }
      }

      try {
        const res = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(phoneId)}?fields=display_phone_number,verified_name`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(12000),
            cache: 'no-store',
          }
        )
        const json = (await res.json().catch(() => null)) as {
          display_phone_number?: string
          verified_name?: string
          error?: { message?: string }
        } | null

        if (!res.ok) {
          return {
            status: 'disconnected',
            detail: json?.error?.message || `Error HTTP ${res.status} en Meta Graph API.`,
          }
        }

        const label = [json?.verified_name, json?.display_phone_number].filter(Boolean).join(' · ')
        return {
          status: 'connected',
          detail: label ? `Meta Business activo (${label})` : 'Meta Business Cloud API conectado.',
        }
      } catch (err) {
        return {
          status: 'disconnected',
          detail: err instanceof Error ? err.message : 'Error consultando Meta Graph API.',
        }
      }
    },

    async connectQr() {
      return {
        ok: false,
        status: isConfigured ? 'connected' : 'unconfigured',
        message: 'Meta Business Cloud API usa Token oficial de Meta, no requiere código QR.',
      }
    },

    async disconnect() {
      return {
        ok: false,
        message: 'Para desconectar Meta Business, limpia o cambia el token en Configuración.',
      }
    },

    async sendText(target: string, text: string): Promise<SendMessageResult> {
      if (!isConfigured) {
        return {
          ok: false,
          mode: 'meta_cloud',
          error: 'Meta Business Cloud API no está configurada.',
        }
      }

      if (target.includes('@g.us')) {
        return {
          ok: false,
          mode: 'meta_cloud',
          error:
            'Meta WhatsApp Cloud API oficial no soporta envío a grupos tradicionales. Usa el conector QR (Evolution) para grupos.',
        }
      }

      try {
        const res = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(phoneId)}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: normalizeWhatsAppPhone(target),
              type: 'text',
              text: { body: text },
            }),
            signal: AbortSignal.timeout(15000),
            cache: 'no-store',
          }
        )

        const json = (await res.json().catch(() => null)) as {
          messages?: Array<{ id?: string }>
          error?: { message?: string }
        } | null

        if (!res.ok) {
          return {
            ok: false,
            mode: 'meta_cloud',
            error: json?.error?.message || `Error HTTP ${res.status} en Meta Cloud API.`,
          }
        }

        return {
          ok: true,
          mode: 'meta_cloud',
          externalId: json?.messages?.[0]?.id || '',
        }
      } catch (err) {
        return {
          ok: false,
          mode: 'meta_cloud',
          error: err instanceof Error ? err.message : 'Error de red enviando por Meta API.',
        }
      }
    },

    async fetchGroups() {
      return {
        ok: false,
        groups: [],
        message:
          'Meta Cloud API oficial no expone listado de grupos de WhatsApp. Cambia a Conector QR (Evolution) si deseas sincronizar grupos.',
      }
    },
  }
}
