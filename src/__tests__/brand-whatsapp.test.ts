import { afterEach, describe, expect, it, vi } from 'vitest'

const ORIGINAL_ENV = { ...process.env }

describe('brand WhatsApp feature flag (WA_ENABLED)', () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV }
    vi.resetModules()
  })

  it('disables WA_NUMBER and returns empty URL when NEXT_PUBLIC_WA_ENABLED=false', async () => {
    process.env.NEXT_PUBLIC_WA_ENABLED = 'false'
    process.env.NEXT_PUBLIC_WA_NUMBER = '573228230206'
    vi.resetModules()

    const brand = await import('@/lib/config/brand')
    expect(brand.WA_ENABLED).toBe(false)
    expect(brand.WA_NUMBER).toBe('')
    expect(brand.buildWhatsAppUrl(brand.WA_NUMBER, 'Hola')).toBe('')
  })

  it('disables WA_NUMBER when phone number is missing even if flag is not false', async () => {
    delete process.env.NEXT_PUBLIC_WA_ENABLED
    process.env.NEXT_PUBLIC_WA_NUMBER = ''
    vi.resetModules()

    const brand = await import('@/lib/config/brand')
    expect(brand.WA_ENABLED).toBe(false)
    expect(brand.WA_NUMBER).toBe('')
    expect(brand.buildWhatsAppUrl('')).toBe('')
  })

  it('enables WA_NUMBER and builds wa.me URL when enabled with valid number', async () => {
    process.env.NEXT_PUBLIC_WA_ENABLED = 'true'
    process.env.NEXT_PUBLIC_WA_NUMBER = '+57 300 111 2233'
    vi.resetModules()

    const brand = await import('@/lib/config/brand')
    expect(brand.WA_ENABLED).toBe(true)
    expect(brand.WA_NUMBER).toBe('573001112233')
    expect(brand.buildWhatsAppUrl(brand.WA_NUMBER, 'Hola')).toBe(
      'https://wa.me/573001112233?text=Hola'
    )
  })
})
