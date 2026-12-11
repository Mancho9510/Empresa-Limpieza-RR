import { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/session'
import { sendWhatsAppMessage } from '@/lib/whatsapp/service'
import { renderWhatsAppTemplate } from '@/lib/whatsapp/templates'
import { BRAND_NAME, SITE_URL } from '@/lib/config/brand'

const SingleRecipientSchema = z.object({
  targetType: z.enum(['client', 'group']),
  recipient: z.string().min(1),
  recipientName: z.string().optional().default(''),
})

const SendWhatsAppSchema = z.union([
  z.object({
    targetType: z.enum(['client', 'group']),
    recipient: z.string().min(1, 'Destinatario requerido'),
    recipientName: z.string().optional().default(''),
    text: z.string().min(1, 'El mensaje no puede estar vacío').max(4000),
    templateSlug: z.string().optional().default(''),
    orderId: z.number().int().positive().nullable().optional(),
  }),
  z.object({
    recipients: z.array(SingleRecipientSchema).min(1).max(30),
    text: z.string().min(1, 'El mensaje no puede estar vacío').max(4000),
    templateSlug: z.string().optional().default(''),
  }),
])

/**
 * POST /api/whatsapp/send
 * Admin: envía mensaje instantáneo (1-a-1, grupo, o difusión controlada de hasta 30 destinatarios).
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = SendWhatsAppSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos de envío inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    if ('recipients' in parsed.data) {
      const results = []
      let sent = 0
      let failed = 0

      for (let i = 0; i < parsed.data.recipients.length; i++) {
        const dest = parsed.data.recipients[i]
        const personalized = renderWhatsAppTemplate(parsed.data.text, {
          nombre: dest.recipientName || 'Cliente',
          tienda: BRAND_NAME,
          link_tienda: SITE_URL,
          link_resena: `${SITE_URL}/#resenas`,
        })

        const res = await sendWhatsAppMessage({
          targetType: dest.targetType,
          recipient: dest.recipient,
          recipientName: dest.recipientName,
          text: personalized,
          templateSlug: parsed.data.templateSlug,
        })

        if (res.ok) sent += 1
        else failed += 1
        results.push({ recipient: dest.recipient, ...res })

        if (i < parsed.data.recipients.length - 1 && res.mode !== 'assisted') {
          await new Promise((resolve) => setTimeout(resolve, 350))
        }
      }

      return Response.json({
        ok: sent > 0,
        batch: true,
        sent,
        failed,
        results,
      })
    }

    const res = await sendWhatsAppMessage({
      targetType: parsed.data.targetType,
      recipient: parsed.data.recipient,
      recipientName: parsed.data.recipientName,
      text: parsed.data.text,
      templateSlug: parsed.data.templateSlug,
      orderId: parsed.data.orderId ?? null,
    })

    return Response.json(res, { status: res.ok ? 200 : 400 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
