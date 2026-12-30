import crypto from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { escapeHtml, fmtCOP, sanitizePostgrestSearch } from '@/lib/utils/format'
import {
  ActualizarEstadoSchema,
  CalificacionSchema,
  PedidoSchema,
} from '@/lib/validators/schemas'
import { authorizeWebhookRequest } from '@/lib/whatsapp/webhook-auth'
import { getClientIp } from '@/lib/ratelimit'

describe('format & sanitization utilities', () => {
  it('strips PostgREST control characters and truncates to 100 chars', () => {
    const dirty = 'juan,id.eq.1,(admin)*%\\%' + 'x'.repeat(150)
    const clean = sanitizePostgrestSearch(dirty)
    expect(clean).not.toMatch(/[,()*%\\]/)
    expect(clean.length).toBeLessThanOrEqual(100)
  })

  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<script>"alert('xss')" & more</script>`)).toBe(
      '&lt;script&gt;&quot;alert(&#39;xss&#39;)&quot; &amp; more&lt;/script&gt;'
    )
  })

  it('formats COP currency cleanly', () => {
    expect(fmtCOP(60_000)).toContain('60.000')
    expect(fmtCOP(undefined)).toContain('0')
  })
})

describe('Zod validation schemas', () => {
  it('validates PedidoSchema happy path and rejects bad phone', () => {
    const base = {
      nombre: 'Ana Pérez',
      telefono: '3001234567',
      ciudad: 'Bogotá',
      departamento: 'Cundinamarca',
      barrio: 'Chapinero',
      direccion: 'Calle 50 #10-20',
      pago: 'NEQUI',
      subtotal: 40_000,
      total: 40_000,
    }
    expect(PedidoSchema.safeParse(base).success).toBe(true)
    expect(PedidoSchema.safeParse({ ...base, telefono: '300-abc' }).success).toBe(false)
  })

  it('validates ActualizarEstadoSchema allowed transitions', () => {
    expect(
      ActualizarEstadoSchema.safeParse({ id: 1, campo: 'estado_pago', valor: 'PAGADO' }).success
    ).toBe(true)
    expect(
      ActualizarEstadoSchema.safeParse({ id: 1, campo: 'estado_pago', valor: 'GRATIS' }).success
    ).toBe(false)
    expect(
      ActualizarEstadoSchema.safeParse({ id: 1, campo: 'estado_envio', valor: 'En camino' }).success
    ).toBe(true)
    expect(
      ActualizarEstadoSchema.safeParse({ id: 1, campo: 'estado_envio', valor: 'Perdido' }).success
    ).toBe(false)
  })

  it('validates CalificacionSchema star bounds', () => {
    expect(CalificacionSchema.safeParse({ estrellas: 5, comentario: 'Excelente' }).success).toBe(true)
    expect(CalificacionSchema.safeParse({ estrellas: 6, comentario: 'Demasiado' }).success).toBe(false)
    expect(CalificacionSchema.safeParse({ estrellas: 0, comentario: 'Inválido' }).success).toBe(false)
  })
})

describe('authorizeWebhookRequest', () => {
  it('accepts valid header or query webhook secret', () => {
    expect(
      authorizeWebhookRequest({
        rawBody: '{}',
        headerSecret: 'my-secret',
        webhookSecret: 'my-secret',
        isProduction: true,
      })
    ).toEqual({ authorized: true })

    expect(
      authorizeWebhookRequest({
        rawBody: '{}',
        urlSecret: 'my-secret',
        webhookSecret: 'my-secret',
        isProduction: true,
      })
    ).toEqual({ authorized: true })
  })

  it('rejects mismatched secret with 401', () => {
    expect(
      authorizeWebhookRequest({
        rawBody: '{}',
        headerSecret: 'wrong',
        webhookSecret: 'my-secret',
        isProduction: true,
      })
    ).toEqual({ authorized: false, status: 401, error: 'Webhook no autorizado' })
  })

  it('validates Meta HMAC-SHA256 signatures and rejects invalid ones', () => {
    const rawBody = JSON.stringify({ event: 'messages.upsert' })
    const appSecret = 'meta-app-secret'
    const validSig =
      'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex')

    expect(
      authorizeWebhookRequest({
        rawBody,
        metaSignature: validSig,
        metaAppSecret: appSecret,
        isProduction: true,
      })
    ).toEqual({ authorized: true })

    expect(
      authorizeWebhookRequest({
        rawBody,
        metaSignature: 'sha256=deadbeef',
        metaAppSecret: appSecret,
        isProduction: true,
      })
    ).toEqual({ authorized: false, status: 401, error: 'Webhook no autorizado' })
  })

  it('fails closed (503) in production when no secret is configured', () => {
    expect(
      authorizeWebhookRequest({
        rawBody: '{}',
        isProduction: true,
      })
    ).toEqual({
      authorized: false,
      status: 503,
      error: 'Webhook no configurado de forma segura',
    })

    expect(
      authorizeWebhookRequest({
        rawBody: '{}',
        isProduction: false,
      })
    ).toEqual({ authorized: true })
  })
})

describe('getClientIp', () => {
  it('prefers first IP in x-forwarded-for, then x-real-ip, then loopback', () => {
    expect(getClientIp(new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' }))).toBe(
      '203.0.113.10'
    )
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.5' }))).toBe('198.51.100.5')
    expect(getClientIp(new Headers())).toBe('127.0.0.1')
  })
})
