import { describe, expect, it } from 'vitest'
import {
  calculateCouponDiscount,
  calculateOrderTotals,
  calculateServerShippingCost,
  parseOrderCode,
} from '@/lib/orders/pricing'

describe('parseOrderCode', () => {
  it('parses plain numeric IDs and LRR-prefixed codes', () => {
    expect(parseOrderCode('42')).toBe(42)
    expect(parseOrderCode('#42')).toBe(42)
    expect(parseOrderCode('LRR-00042')).toBe(42)
    expect(parseOrderCode('lrr-7')).toBe(7)
    expect(parseOrderCode('  LRR_00105  ')).toBe(105)
  })

  it('rejects empty, non-numeric, zero, and negative values', () => {
    expect(parseOrderCode('')).toBeNull()
    expect(parseOrderCode(null)).toBeNull()
    expect(parseOrderCode(undefined)).toBeNull()
    expect(parseOrderCode('abc')).toBeNull()
    expect(parseOrderCode('-5')).toBeNull()
    expect(parseOrderCode('0')).toBeNull()
    expect(parseOrderCode('LRR-0')).toBeNull()
    expect(parseOrderCode('42a')).toBeNull()
  })
})

describe('calculateCouponDiscount', () => {
  const now = new Date('2026-12-30T12:00:00Z')

  it('calculates percentage and fixed discounts', () => {
    expect(
      calculateCouponDiscount(100_000, { tipo: 'PORCENTAJE', valor: 15, activo: true }, now)
    ).toEqual({ valid: true, discount: 15_000 })

    expect(
      calculateCouponDiscount(100_000, { tipo: 'VALOR_FIJO', valor: 12_000, activo: true }, now)
    ).toEqual({ valid: true, discount: 12_000 })
  })

  it('caps discount at subtotal and percentage at 100%', () => {
    expect(
      calculateCouponDiscount(20_000, { tipo: 'VALOR_FIJO', valor: 50_000, activo: true }, now)
    ).toEqual({ valid: true, discount: 20_000 })

    expect(
      calculateCouponDiscount(20_000, { tipo: 'PORCENTAJE', valor: 150, activo: true }, now)
    ).toEqual({ valid: true, discount: 20_000 })
  })

  it('rejects inactive, expired, exhausted, and null coupons', () => {
    expect(calculateCouponDiscount(50_000, null, now)).toEqual({ valid: false, discount: 0 })
    expect(
      calculateCouponDiscount(50_000, { tipo: 'PORCENTAJE', valor: 10, activo: false }, now)
    ).toEqual({ valid: false, discount: 0 })
    expect(
      calculateCouponDiscount(
        50_000,
        { tipo: 'PORCENTAJE', valor: 10, activo: true, vencimiento: '2026-12-01T00:00:00Z' },
        now
      )
    ).toEqual({ valid: false, discount: 0 })
    expect(
      calculateCouponDiscount(
        50_000,
        { tipo: 'PORCENTAJE', valor: 10, activo: true, usos_maximos: 5, usos_actuales: 5 },
        now
      )
    ).toEqual({ valid: false, discount: 0 })
  })
})

describe('calculateServerShippingCost', () => {
  it('forces shipping cost to 0 for public checkout even if manipulated', () => {
    expect(calculateServerShippingCost({ allowCustomShipping: false, requestedShipping: 15_000 })).toBe(0)
    expect(calculateServerShippingCost({ allowCustomShipping: false, requestedShipping: -5_000 })).toBe(0)
  })

  it('allows rounded non-negative custom shipping only for Admin POS', () => {
    expect(calculateServerShippingCost({ allowCustomShipping: true, requestedShipping: 8_500.4 })).toBe(8_500)
    expect(calculateServerShippingCost({ allowCustomShipping: true, requestedShipping: -100 })).toBe(0)
    expect(calculateServerShippingCost({ allowCustomShipping: true })).toBe(0)
  })
})

describe('calculateOrderTotals', () => {
  it('combines subtotal, valid coupon, and server shipping rule', () => {
    const publicTotals = calculateOrderTotals({
      subtotal: 80_000,
      coupon: { tipo: 'PORCENTAJE', valor: 10, activo: true },
      allowCustomShipping: false,
      requestedShipping: 9_999,
    })
    expect(publicTotals).toEqual({
      subtotal: 80_000,
      discount: 8_000,
      shippingCost: 0,
      total: 72_000,
      couponApplied: true,
    })

    const posTotals = calculateOrderTotals({
      subtotal: 80_000,
      coupon: { tipo: 'VALOR_FIJO', valor: 10_000, activo: true },
      allowCustomShipping: true,
      requestedShipping: 7_000,
    })
    expect(posTotals).toEqual({
      subtotal: 80_000,
      discount: 10_000,
      shippingCost: 7_000,
      total: 77_000,
      couponApplied: true,
    })
  })
})
