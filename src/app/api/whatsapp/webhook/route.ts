import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWhatsAppConfigRaw } from '@/lib/whatsapp/service'
import { authorizeWebhookRequest } from '@/lib/whatsapp/webhook-auth'

/**
 * GET /api/whatsapp/webhook
 * Verificación de Webhook de Meta WhatsApp Cloud API.
 */
export async function GET(request: NextRequest) {
  try {
    const mode = request.nextUrl.searchParams.get('hub.mode')
    const token = request.nextUrl.searchParams.get('hub.verify_token')
    const challenge = request.nextUrl.searchParams.get('hub.challenge')

    const { config } = await getWhatsAppConfigRaw()
    const expectedToken =
      config.meta_verify_token || process.env.META_WA_VERIFY_TOKEN || ''

    if (mode === 'subscribe' && expectedToken && token === expectedToken && challenge) {
      return new Response(challenge, {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      })
    }

    return Response.json({ ok: false, error: 'Token de verificación inválido' }, { status: 403 })
  } catch {
    return Response.json({ ok: false, error: 'Error verificando webhook' }, { status: 500 })
  }
}

/**
 * POST /api/whatsapp/webhook
 * Recibe mensajes entrantes desde Evolution API (Render) o Meta Business Cloud API.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text()
    const { config } = await getWhatsAppConfigRaw()

    const auth = authorizeWebhookRequest({
      rawBody,
      urlSecret: request.nextUrl.searchParams.get('secret'),
      headerSecret: request.headers.get('x-webhook-secret'),
      metaSignature: request.headers.get('x-hub-signature-256'),
      webhookSecret: config.webhook_secret || process.env.WHATSAPP_WEBHOOK_SECRET || '',
      metaAppSecret: process.env.META_APP_SECRET || '',
      isProduction: process.env.NODE_ENV === 'production',
    })

    if (!auth.authorized) {
      return Response.json({ ok: false, error: auth.error }, { status: auth.status })
    }

    let body: Record<string, unknown> | null = null
    try {
      body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null
    } catch {
      body = null
    }
    if (!body) {
      return Response.json({ ok: true, ignored: true })
    }

    const entriesToInsert: Array<{
      direction: 'inbound'
      target_type: 'client' | 'group'
      recipient_jid: string
      recipient_name: string
      message_text: string
      template_slug: string
      provider: string
      status: string
      external_id: string
      error_message: string
    }> = []

    // 1. Evolution API v2 webhook payload
    if (body.event === 'messages.upsert' || body.data) {
      const rawData = body.data as
        | {
            key?: { remoteJid?: string; fromMe?: boolean; id?: string; participant?: string }
            pushName?: string
            message?: {
              conversation?: string
              extendedTextMessage?: { text?: string }
              imageMessage?: { caption?: string }
              videoMessage?: { caption?: string }
            }
          }
        | undefined

      const key = rawData?.key
      if (key && !key.fromMe && key.remoteJid) {
        const jid = String(key.remoteJid)
        const text =
          rawData.message?.conversation ||
          rawData.message?.extendedTextMessage?.text ||
          rawData.message?.imageMessage?.caption ||
          rawData.message?.videoMessage?.caption ||
          ''

        if (text.trim()) {
          const isGroup = jid.endsWith('@g.us')
          entriesToInsert.push({
            direction: 'inbound',
            target_type: isGroup ? 'group' : 'client',
            recipient_jid: isGroup ? jid : jid.replace(/@s\.whatsapp\.net$/i, ''),
            recipient_name: String(rawData.pushName || jid),
            message_text: text.trim(),
            template_slug: '',
            provider: 'evolution',
            status: 'received',
            external_id: String(key.id || ''),
            error_message: '',
          })
        }
      }
    }

    // 2. Meta Cloud API webhook payload
    if (Array.isArray(body.entry)) {
      for (const entry of body.entry as Array<{
        changes?: Array<{
          value?: {
            contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>
            messages?: Array<{
              id?: string
              from?: string
              type?: string
              text?: { body?: string }
            }>
          }
        }>
      }>) {
        for (const change of entry.changes || []) {
          const val = change.value
          if (!val || !Array.isArray(val.messages)) continue
          const contacts = val.contacts || []

          for (const msg of val.messages) {
            const text = msg.text?.body || ''
            if (!text.trim() || !msg.from) continue
            const contact = contacts.find((c) => c.wa_id === msg.from)
            entriesToInsert.push({
              direction: 'inbound',
              target_type: 'client',
              recipient_jid: msg.from,
              recipient_name: contact?.profile?.name || msg.from,
              message_text: text.trim(),
              template_slug: '',
              provider: 'meta_cloud',
              status: 'received',
              external_id: String(msg.id || ''),
              error_message: '',
            })
          }
        }
      }
    }

    if (entriesToInsert.length > 0) {
      const supabase = createAdminClient()
      await supabase.from('whatsapp_messages').insert(entriesToInsert)
    }

    return Response.json({ ok: true, saved: entriesToInsert.length })
  } catch (err) {
    console.error('WhatsApp webhook error:', err)
    return Response.json({ ok: true, ignored: true })
  }
}
