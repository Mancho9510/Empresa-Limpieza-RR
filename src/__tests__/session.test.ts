import { beforeEach, describe, expect, it, vi } from 'vitest'

const cookieMap = new Map<string, string>()

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const value = cookieMap.get(name)
      return value ? { name, value } : undefined
    },
    set: (name: string, value: string) => {
      cookieMap.set(name, value)
    },
    delete: (name: string) => {
      cookieMap.delete(name)
    },
  })),
}))

import {
  createAdminSession,
  decrypt,
  encrypt,
  requireAdmin,
  requireSuperAdmin,
} from '@/lib/auth/session'

describe('auth session JWT & role guards', () => {
  beforeEach(() => {
    cookieMap.clear()
    process.env.SESSION_SECRET = 'test-secret-key-for-vitest-32-chars-min'
  })

  it('encrypts and decrypts valid admin and superadmin tokens', async () => {
    const adminToken = await encrypt({ userId: 'u1', role: 'admin' })
    const decodedAdmin = await decrypt(adminToken)
    expect(decodedAdmin?.userId).toBe('u1')
    expect(decodedAdmin?.role).toBe('admin')

    const superToken = await encrypt({ userId: 'u2', role: 'superadmin' })
    const decodedSuper = await decrypt(superToken)
    expect(decodedSuper?.userId).toBe('u2')
    expect(decodedSuper?.role).toBe('superadmin')
  })

  it('rejects tampered or malformed JWTs', async () => {
    const token = await encrypt({ userId: 'u1', role: 'admin' })
    expect(await decrypt(`${token}tampered`)).toBeNull()
    expect(await decrypt('not-a-jwt')).toBeNull()
  })

  it('enforces admin vs superadmin guards', async () => {
    await expect(requireAdmin()).rejects.toThrow('No autorizado')

    await createAdminSession('admin-1', 'admin')
    const adminSession = await requireAdmin()
    expect(adminSession.userId).toBe('admin-1')
    await expect(requireSuperAdmin()).rejects.toThrow('No autorizado')

    await createAdminSession('super-1', 'superadmin')
    const superSession = await requireSuperAdmin()
    expect(superSession.role).toBe('superadmin')
  })
})
