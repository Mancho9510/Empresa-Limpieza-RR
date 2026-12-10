/**
 * Centralized Brand & Contact Configuration — Limpieza RR (SSOT)
 */

export const BRAND_NAME = 'Limpieza RR'
export const BRAND_TAGLINE = 'Productos de limpieza premium para tu hogar'

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://limpiezarr.com'

export const WA_NUMBER = (process.env.NEXT_PUBLIC_WA_NUMBER || '573228230206').replace(/\D/g, '')

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'limpiezarradmin@gmail.com'

export const PAYMENT_ACCOUNT = process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT || '320 334 6819'

export const DEFAULT_CITY = 'Bogotá'
export const DEFAULT_DEPARTMENT = 'Cundinamarca'

/**
 * Normalizes a Colombian WhatsApp phone number (adds 57 prefix when 10 digits).
 */
export function normalizeWhatsAppPhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return WA_NUMBER
  if (digits.length === 10 && !digits.startsWith('57')) {
    return `57${digits}`
  }
  return digits
}

/**
 * Formats a WhatsApp number for human display (e.g. "+57 322 823 0206").
 */
export function formatWhatsAppDisplay(phone: string): string {
  const normalized = normalizeWhatsAppPhone(phone)
  if (normalized.length === 12 && normalized.startsWith('57')) {
    return `+57 ${normalized.slice(2, 5)} ${normalized.slice(5, 8)} ${normalized.slice(8, 12)}`
  }
  return normalized
}

/**
 * Builds a safe https://wa.me URL with optional prefilled message.
 */
export function buildWhatsAppUrl(phone: string, text?: string): string {
  const normalized = normalizeWhatsAppPhone(phone)
  if (!text) return `https://wa.me/${normalized}`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
}
