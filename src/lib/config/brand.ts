/**
 * Centralized Brand & Contact Configuration — Limpieza RR (SSOT)
 */
import { fmtCOP } from '@/lib/utils/format'

export const BRAND_NAME = 'Limpieza RR'
export const BRAND_TAGLINE = 'Productos de limpieza premium para tu hogar'

export const CURRENCY_CODE = 'COP'
export const FREE_SHIPPING_THRESHOLD = 60000
export const FREE_SHIPPING_MIN = FREE_SHIPPING_THRESHOLD

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://limpiezarr.com'

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'limpiezarradmin@gmail.com'
export const PUBLIC_SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || ADMIN_EMAIL

const RAW_WA_NUMBER = (process.env.NEXT_PUBLIC_WA_NUMBER || '').replace(/\D/g, '')
export const WA_ENABLED =
  process.env.NEXT_PUBLIC_WA_ENABLED !== 'false' && RAW_WA_NUMBER.length >= 7
export const WA_NUMBER = WA_ENABLED ? RAW_WA_NUMBER : ''

export const PAYMENT_ACCOUNT = process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT || '320 334 6819'

export const DEFAULT_CITY = 'Bogotá'
export const DEFAULT_DEPARTMENT = 'Cundinamarca'

/**
 * Computes free shipping progress based on subtotal in COP.
 */
export function getFreeShippingProgress(subtotal: number): {
  threshold: number
  remaining: number
  qualified: boolean
  pct: number
} {
  const safeSubtotal = Number.isFinite(subtotal) && subtotal > 0 ? subtotal : 0
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - safeSubtotal)
  const qualified = safeSubtotal >= FREE_SHIPPING_THRESHOLD
  const pct = Math.min(100, Math.round((safeSubtotal / FREE_SHIPPING_THRESHOLD) * 100))
  return {
    threshold: FREE_SHIPPING_THRESHOLD,
    remaining,
    qualified,
    pct,
  }
}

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
  if (!normalized) return ''
  if (!text) return `https://wa.me/${normalized}`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
}

/**
 * Builds a WhatsApp inquiry URL for a specific storefront product.
 */
export function buildProductInquiryUrl(
  product: { nombre: string; tamano?: string; precio: number; stock?: number | null },
  qty: number = 1
): string {
  const sizeLabel = product.tamano ? ` (${product.tamano})` : ''
  const isOut = product.stock !== null && product.stock !== undefined && product.stock <= 0
  const safeQty = Number.isFinite(qty) && qty >= 1 ? Math.floor(qty) : 1
  const message = isOut
    ? `Hola ${BRAND_NAME}, vi que *${product.nombre}${sizeLabel}* está agotado. ¿Cuándo vuelve a estar disponible?`
    : `Hola ${BRAND_NAME}, me interesa *${product.nombre}${sizeLabel}* (${safeQty} ${safeQty === 1 ? 'unidad' : 'unidades'} · ${fmtCOP(product.precio * safeQty)} COP). ¿Me das más información?`
  return buildWhatsAppUrl(WA_NUMBER, message)
}

export const buildProductWhatsAppUrl = buildProductInquiryUrl

/**
 * Builds a WhatsApp checkout/order summary URL from the active shopping cart.
 */
export function buildCartWhatsAppUrl(
  items: Array<{ nombre: string; tamano?: string; precio: number; qty: number }>,
  opts: {
    subtotal: number
    discount: number
    total: number
    couponCode?: string | null
  }
): string {
  const { qualified } = getFreeShippingProgress(opts.subtotal)
  const lines = [
    `Hola *${BRAND_NAME}*, quiero hacer este pedido:`,
    '',
    ...items.map((item) => {
      const size = item.tamano ? ` (${item.tamano})` : ''
      return `• ${item.qty}× ${item.nombre}${size} — ${fmtCOP(item.precio * item.qty)}`
    }),
    '',
    `Subtotal: ${fmtCOP(opts.subtotal)} COP`,
  ]

  if (opts.discount > 0) {
    const couponInfo = opts.couponCode ? ` (${opts.couponCode})` : ''
    lines.push(`Descuento${couponInfo}: -${fmtCOP(opts.discount)} COP`)
  }

  lines.push(
    qualified
      ? 'Envío: ¡GRATIS en Bogotá!'
      : 'Envío: Por coordinar según zona'
  )
  lines.push(`*Total a pagar: ${fmtCOP(opts.total)} COP*`)

  return buildWhatsAppUrl(WA_NUMBER, lines.join('\n'))
}
