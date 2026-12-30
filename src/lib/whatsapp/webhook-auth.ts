import crypto from 'node:crypto'

/**
 * Constant-time string comparison via SHA-256 digests so length mismatches
 * do not short-circuit timing.
 */
export function timingSafeEqualStr(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest()
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

/**
 * Verifies Meta WhatsApp Cloud API `X-Hub-Signature-256` HMAC-SHA256 header.
 */
export function verifyMetaHubSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!signatureHeader || !appSecret) return false
  if (!signatureHeader.startsWith('sha256=')) return false

  const expected =
    'sha256=' +
    crypto.createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex')

  return timingSafeEqualStr(signatureHeader, expected)
}

export interface WebhookAuthInput {
  rawBody: string
  urlSecret?: string | null
  headerSecret?: string | null
  metaSignature?: string | null
  webhookSecret?: string | null
  metaAppSecret?: string | null
  isProduction: boolean
}

export type WebhookAuthResult =
  | { authorized: true }
  | { authorized: false; status: 401 | 503; error: string }

/**
 * Authorizes incoming WhatsApp webhook requests (Evolution API / Meta Cloud API).
 * Fails closed (503) in production when neither secret nor Meta App Secret is configured.
 */
export function authorizeWebhookRequest(input: WebhookAuthInput): WebhookAuthResult {
  const webhookSecret = input.webhookSecret?.trim() || ''
  const metaAppSecret = input.metaAppSecret?.trim() || ''

  if (!webhookSecret && !metaAppSecret) {
    if (input.isProduction) {
      return {
        authorized: false,
        status: 503,
        error: 'Webhook no configurado de forma segura',
      }
    }
    return { authorized: true }
  }

  if (webhookSecret) {
    const headerSecret = input.headerSecret || ''
    const urlSecret = input.urlSecret || ''
    if (
      (headerSecret && timingSafeEqualStr(headerSecret, webhookSecret)) ||
      (urlSecret && timingSafeEqualStr(urlSecret, webhookSecret))
    ) {
      return { authorized: true }
    }
  }

  if (
    metaAppSecret &&
    verifyMetaHubSignature(input.rawBody, input.metaSignature || null, metaAppSecret)
  ) {
    return { authorized: true }
  }

  return {
    authorized: false,
    status: 401,
    error: 'Webhook no autorizado',
  }
}
