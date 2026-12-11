import 'server-only'
import { normalizeWhatsAppPhone } from '@/lib/config/brand'
import type {
  RemoteWhatsAppGroup,
  SendMessageResult,
  WhatsAppConfigRow,
  WhatsAppConnectionStatus,
  WhatsAppProviderAdapter,
} from '../types'

function normalizeBaseUrl(raw: string): string {
  return String(raw || '').trim().replace(/\/+$/, '')
}

function formatEvolutionTarget(target: string): string {
  const trimmed = String(target || '').trim()
  if (trimmed.includes('@g.us') || trimmed.includes('@s.whatsapp.net')) {
    return trimmed
  }
  return normalizeWhatsAppPhone(trimmed)
}

async function evoFetch<T = Record<string, unknown>>(
  baseUrl: string,
  apiKey: string,
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
        ...(init.headers || {}),
      },
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    })
    const json = (await res.json().catch(() => null)) as T | null
    if (!res.ok) {
      const errMsg =
        (json as { message?: string; error?: string } | null)?.message ||
        (json as { error?: string } | null)?.error ||
        `HTTP ${res.status}`
      return { ok: false, status: res.status, data: json, error: errMsg }
    }
    return { ok: true, status: res.status, data: json }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Error conectando con Evolution API',
    }
  }
}

export function createEvolutionProvider(config: WhatsAppConfigRow): WhatsAppProviderAdapter {
  const baseUrl = normalizeBaseUrl(config.evolution_url)
  const apiKey = String(config.evolution_api_key || '').trim()
  const instance = encodeURIComponent(String(config.evolution_instance || 'limpiezarr').trim())

  const isConfigured = Boolean(baseUrl && apiKey && instance)

  return {
    async getStatus(): Promise<{ status: WhatsAppConnectionStatus; detail: string }> {
      if (!isConfigured) {
        return {
          status: 'unconfigured',
          detail: 'Falta URL de Render o API Key de Evolution API.',
        }
      }

      const res = await evoFetch<{
        instance?: { state?: string; status?: string }
        state?: string
      }>(baseUrl, apiKey, `/instance/connectionState/${instance}`, { method: 'GET' })

      if (!res.ok) {
        if (res.status === 404) {
          return {
            status: 'disconnected',
            detail: 'Instancia aún no creada. Haz clic en "Generar QR" para crearla.',
          }
        }
        return {
          status: 'disconnected',
          detail: res.error || 'No se pudo consultar el estado de Evolution API.',
        }
      }

      const rawState = String(
        res.data?.instance?.state || res.data?.instance?.status || res.data?.state || ''
      ).toLowerCase()

      if (rawState === 'open' || rawState === 'connected') {
        return { status: 'connected', detail: 'WhatsApp conectado y listo para enviar.' }
      }
      if (rawState === 'connecting') {
        return { status: 'connecting', detail: 'Esperando escaneo del código QR.' }
      }
      return { status: 'disconnected', detail: `Estado actual: ${rawState || 'desconectado'}` }
    },

    async connectQr() {
      if (!isConfigured) {
        return {
          ok: false,
          status: 'unconfigured',
          message: 'Configura primero la URL de Render y el API Key de Evolution API.',
        }
      }

      // 1. Ensure instance exists (ignore if already created)
      await evoFetch(baseUrl, apiKey, '/instance/create', {
        method: 'POST',
        body: JSON.stringify({
          instanceName: decodeURIComponent(instance),
          integration: 'WHATSAPP-BAILEYS',
          qrcode: true,
        }),
      })

      // 2. Fetch QR / connection payload
      const res = await evoFetch<{
        base64?: string
        code?: string
        pairingCode?: string
        qrcode?: { base64?: string; code?: string; pairingCode?: string }
        instance?: { state?: string; status?: string }
      }>(baseUrl, apiKey, `/instance/connect/${instance}`, { method: 'GET' })

      if (!res.ok || !res.data) {
        return {
          ok: false,
          status: 'disconnected',
          message: res.error || 'No se pudo generar el código QR.',
        }
      }

      const state = String(res.data.instance?.state || res.data.instance?.status || '').toLowerCase()
      if (state === 'open') {
        return {
          ok: true,
          status: 'connected',
          message: 'La instancia ya está conectada.',
        }
      }

      const rawBase64 = res.data.base64 || res.data.qrcode?.base64 || ''
      const qrBase64 =
        rawBase64 && !rawBase64.startsWith('data:')
          ? `data:image/png;base64,${rawBase64}`
          : rawBase64

      return {
        ok: true,
        qrBase64: qrBase64 || undefined,
        pairingCode: res.data.pairingCode || res.data.qrcode?.pairingCode || res.data.code,
        status: qrBase64 ? 'connecting' : 'disconnected',
        message: qrBase64
          ? 'Escanea el código QR desde WhatsApp → Dispositivos vinculados.'
          : 'Sin QR disponible aún; verifica el estado en unos segundos.',
      }
    },

    async disconnect() {
      if (!isConfigured) {
        return { ok: false, message: 'Evolution API no configurada.' }
      }
      const res = await evoFetch(baseUrl, apiKey, `/instance/logout/${instance}`, {
        method: 'DELETE',
      })
      return {
        ok: res.ok,
        message: res.ok ? 'Sesión de WhatsApp cerrada.' : res.error,
      }
    },

    async sendText(target: string, text: string): Promise<SendMessageResult> {
      if (!isConfigured) {
        return {
          ok: false,
          mode: 'evolution',
          error: 'Evolution API no está configurada.',
        }
      }

      const formattedNumber = formatEvolutionTarget(target)
      const res = await evoFetch<{ key?: { id?: string }; messageId?: string }>(
        baseUrl,
        apiKey,
        `/message/sendText/${instance}`,
        {
          method: 'POST',
          body: JSON.stringify({
            number: formattedNumber,
            text,
          }),
        }
      )

      if (!res.ok) {
        return {
          ok: false,
          mode: 'evolution',
          error: res.error || 'Error al enviar mensaje por Evolution API.',
        }
      }

      return {
        ok: true,
        mode: 'evolution',
        externalId: res.data?.key?.id || res.data?.messageId || '',
      }
    },

    async fetchGroups() {
      if (!isConfigured) {
        return { ok: false, groups: [], message: 'Evolution API no configurada.' }
      }

      const res = await evoFetch<
        Array<{
          id?: string
          jid?: string
          subject?: string
          name?: string
          size?: number
          participants?: unknown[]
        }>
      >(baseUrl, apiKey, `/group/fetchAllGroups/${instance}?getParticipants=false`, {
        method: 'GET',
      })

      if (!res.ok || !Array.isArray(res.data)) {
        return {
          ok: false,
          groups: [],
          message: res.error || 'No se pudieron obtener los grupos desde WhatsApp.',
        }
      }

      const groups: RemoteWhatsAppGroup[] = res.data
        .filter((g) => Boolean(g.id || g.jid))
        .map((g) => ({
          jid: String(g.id || g.jid),
          name: String(g.subject || g.name || g.id || 'Grupo sin nombre'),
          participantsCount: Number(g.size ?? g.participants?.length ?? 0),
        }))
        .sort((a, b) => a.name.localeCompare(b.name))

      return { ok: true, groups }
    },
  }
}
