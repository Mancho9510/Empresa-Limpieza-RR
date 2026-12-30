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
      signal: AbortSignal.timeout(25000),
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

type EvoConnectPayload = {
  base64?: string
  code?: string
  pairingCode?: string
  count?: number
  qrcode?: { base64?: string; code?: string; pairingCode?: string; count?: number }
  qr?: { base64?: string; code?: string; pairingCode?: string }
  instance?: { state?: string; status?: string }
}

function extractQrPayload(data: EvoConnectPayload | null | undefined): {
  qrBase64?: string
  pairingCode?: string
  state: string
} {
  if (!data) return { state: '' }
  const state = String(data.instance?.state || data.instance?.status || '').toLowerCase()
  const rawBase64 = data.base64 || data.qrcode?.base64 || data.qr?.base64 || ''
  const qrBase64 =
    rawBase64 && !rawBase64.startsWith('data:')
      ? `data:image/png;base64,${rawBase64}`
      : rawBase64 || undefined
  const pairingCode =
    data.pairingCode || data.qrcode?.pairingCode || data.qr?.pairingCode || data.code || undefined

  return { qrBase64, pairingCode, state }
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

    async connectQr(options?: { phoneNumber?: string; resetFirst?: boolean }) {
      if (!isConfigured) {
        return {
          ok: false,
          status: 'unconfigured' as WhatsAppConnectionStatus,
          message: 'Configura primero la URL de Render y el API Key de Evolution API.',
        }
      }

      const cleanPhone = options?.phoneNumber?.replace(/\D/g, '')
      const normalizedPhone = cleanPhone && cleanPhone.length >= 7 ? normalizeWhatsAppPhone(cleanPhone) : ''

      if (options?.resetFirst) {
        await evoFetch(baseUrl, apiKey, `/instance/logout/${instance}`, { method: 'DELETE' })
        await evoFetch(baseUrl, apiKey, `/instance/delete/${instance}`, { method: 'DELETE' })
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }

      // 1. Ensure instance exists and check if create already returns QR
      const createRes = await evoFetch<EvoConnectPayload>(baseUrl, apiKey, '/instance/create', {
        method: 'POST',
        body: JSON.stringify({
          instanceName: decodeURIComponent(instance),
          integration: 'WHATSAPP-BAILEYS',
          qrcode: true,
          ...(normalizedPhone ? { number: normalizedPhone } : {}),
        }),
      })

      if (createRes.status === 401) {
        return {
          ok: false,
          status: 'disconnected' as WhatsAppConnectionStatus,
          message:
            'API Key rechazada por Evolution API (401). Verifica que coincida exactamente con AUTHENTICATION_API_KEY en Render.',
        }
      }

      if (createRes.ok) {
        const createdQr = extractQrPayload(createRes.data)
        if (createdQr.state === 'open') {
          return {
            ok: true,
            status: 'connected' as WhatsAppConnectionStatus,
            message: 'La instancia ya está conectada.',
          }
        }
        if (createdQr.qrBase64 || createdQr.pairingCode) {
          return {
            ok: true,
            qrBase64: createdQr.qrBase64,
            pairingCode: createdQr.pairingCode,
            status: 'connecting' as WhatsAppConnectionStatus,
            message: createdQr.qrBase64
              ? 'Escanea el código QR desde WhatsApp → Dispositivos vinculados.'
              : 'Código de emparejamiento generado.',
          }
        }
      }

      // 2. Poll GET /instance/connect/{instance} up to 4 times (Baileys cold start / count: 0)
      const connectPath = normalizedPhone
        ? `/instance/connect/${instance}?number=${encodeURIComponent(normalizedPhone)}`
        : `/instance/connect/${instance}`

      let lastRes: { ok: boolean; status: number; data: EvoConnectPayload | null; error?: string } | null = null

      for (let attempt = 0; attempt < 4; attempt++) {
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 2000))
        }

        const res = await evoFetch<EvoConnectPayload>(baseUrl, apiKey, connectPath, { method: 'GET' })
        lastRes = res

        if (res.status === 401) {
          return {
            ok: false,
            status: 'disconnected' as WhatsAppConnectionStatus,
            message:
              'API Key rechazada por Evolution API (401). Verifica que coincida exactamente con AUTHENTICATION_API_KEY en Render.',
          }
        }

        if (res.ok && res.data) {
          const parsed = extractQrPayload(res.data)
          if (parsed.state === 'open') {
            return {
              ok: true,
              status: 'connected' as WhatsAppConnectionStatus,
              message: 'La instancia ya está conectada.',
            }
          }
          if (parsed.qrBase64 || parsed.pairingCode) {
            return {
              ok: true,
              qrBase64: parsed.qrBase64,
              pairingCode: parsed.pairingCode,
              status: 'connecting' as WhatsAppConnectionStatus,
              message: parsed.qrBase64
                ? 'Escanea el código QR desde WhatsApp → Dispositivos vinculados.'
                : 'Código de emparejamiento generado.',
            }
          }
        }
      }

      const rawDetail = lastRes?.error
        ? lastRes.error
        : lastRes?.data
        ? JSON.stringify(lastRes.data).slice(0, 160)
        : 'sin respuesta'

      return {
        ok: false,
        status: 'disconnected' as WhatsAppConnectionStatus,
        message: `Evolution API no devolvió el QR tras 4 intentos (${rawDetail}). Prueba "Reiniciar instancia" o verifica CONFIG_SESSION_PHONE_VERSION en Render.`,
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
