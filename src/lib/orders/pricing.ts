/**
 * Pure Order Pricing, Coupon & Order-Code Helpers — Limpieza RR
 * Shared between API Route Handlers and unit tests (no 'server-only').
 */

export interface CouponCandidate {
  tipo: string
  valor: number
  activo?: boolean | null
  vencimiento?: string | null
  usos_maximos?: number | null
  usos_actuales?: number | null
}

/**
 * Parses a customer-facing order code such as "42", "#42", "LRR-00042", or "lrr-7".
 * Returns a positive integer order ID or null if invalid.
 */
export function parseOrderCode(raw: string | null | undefined): number | null {
  if (!raw) return null
  const trimmed = String(raw).trim()
  if (!trimmed) return null

  const normalized = trimmed.replace(/^(LRR[-_\s]*|#)/i, '').trim()
  if (!/^\d+$/.test(normalized)) return null

  const id = Number(normalized)
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return id
}

/**
 * Validates coupon eligibility and computes server-side discount capped at subtotal.
 */
export function calculateCouponDiscount(
  subtotal: number,
  coupon: CouponCandidate | null,
  now: Date = new Date()
): { valid: boolean; discount: number } {
  const safeSubtotal = Math.max(0, Number.isFinite(subtotal) ? subtotal : 0)
  if (!coupon || coupon.activo === false) {
    return { valid: false, discount: 0 }
  }

  if (coupon.vencimiento) {
    const exp = new Date(coupon.vencimiento)
    if (!Number.isNaN(exp.getTime()) && exp < now) {
      return { valid: false, discount: 0 }
    }
  }

  if (
    coupon.usos_maximos != null &&
    (coupon.usos_actuales || 0) >= coupon.usos_maximos
  ) {
    return { valid: false, discount: 0 }
  }

  const value = Number(coupon.valor)
  if (!Number.isFinite(value) || value <= 0) {
    return { valid: false, discount: 0 }
  }

  if (coupon.tipo === 'PORCENTAJE') {
    const pct = Math.min(100, value)
    return {
      valid: true,
      discount: Math.min(safeSubtotal, Math.round(safeSubtotal * (pct / 100))),
    }
  }

  return {
    valid: true,
    discount: Math.min(safeSubtotal, Math.round(value)),
  }
}

/**
 * Computes authoritative shipping cost on the server.
 * Public checkout always stores 0 (free shipping >= threshold or coordinated via WhatsApp).
 * Only authenticated Admin POS orders may set a custom shipping fee.
 */
export function calculateServerShippingCost(opts: {
  allowCustomShipping: boolean
  requestedShipping?: number
}): number {
  if (!opts.allowCustomShipping) return 0
  const val = Number(opts.requestedShipping ?? 0)
  if (!Number.isFinite(val) || val <= 0) return 0
  return Math.round(val)
}

/**
 * Computes final order totals deterministically on the server.
 */
export function calculateOrderTotals(params: {
  subtotal: number
  coupon: CouponCandidate | null
  allowCustomShipping: boolean
  requestedShipping?: number
  now?: Date
}): {
  subtotal: number
  discount: number
  shippingCost: number
  total: number
  couponApplied: boolean
} {
  const safeSubtotal = Math.max(0, Math.round(Number.isFinite(params.subtotal) ? params.subtotal : 0))
  const couponResult = calculateCouponDiscount(safeSubtotal, params.coupon, params.now)
  const shippingCost = calculateServerShippingCost({
    allowCustomShipping: params.allowCustomShipping,
    requestedShipping: params.requestedShipping,
  })
  const total = Math.max(0, safeSubtotal - couponResult.discount + shippingCost)

  return {
    subtotal: safeSubtotal,
    discount: couponResult.discount,
    shippingCost,
    total,
    couponApplied: couponResult.valid,
  }
}
