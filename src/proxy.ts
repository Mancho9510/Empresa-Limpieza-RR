import { NextRequest, NextResponse } from 'next/server'
import { isOriginAllowed } from '@/lib/security/cors'
import { getSecurityHeaders } from '@/lib/security/csp'
import { Ratelimit } from '@upstash/ratelimit'
import { redis } from '@/lib/redis'
import {
  getClientIp,
  reportRateLimitFailOpen,
  warnMissingRateLimitConfig,
} from '@/lib/ratelimit'

const ratelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, '10 s'),
      analytics: true,
    })
  : null

/**
 * Proxy — Limpieza RR (Next.js 16)
 * Applies rate limiting, unified security headers, CORS, and admin cookie guard.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const origin = request.headers.get('origin')
  const isDev = process.env.NODE_ENV === 'development'

  // 0. Rate limiting for API and Sentry tunnel
  if (pathname.startsWith('/api/') || pathname.startsWith('/monitoring')) {
    if (!ratelimit) {
      warnMissingRateLimitConfig('proxy')
    } else {
      const namespace = pathname.startsWith('/api/') ? 'api' : 'sentry'
      try {
        const ip = getClientIp(request.headers)
        const { success } = await ratelimit.limit(`${namespace}_${ip}`)
        if (!success) {
          return NextResponse.json(
            { ok: false, error: 'Demasiadas peticiones. Por favor, intenta de nuevo más tarde.' },
            { status: 429 }
          )
        }
      } catch (error) {
        // Fail-open controlled: log structured warning and report sampled error to Sentry
        reportRateLimitFailOpen('proxy', error, { namespace, pathname })
      }
    }
  }

  // 1. CORS preflight for API routes
  if (pathname.startsWith('/api/') && request.method === 'OPTIONS') {
    const preflightResponse = new NextResponse(null, { status: 204 })

    if (origin && isOriginAllowed(origin)) {
      preflightResponse.headers.set('Access-Control-Allow-Origin', origin)
      preflightResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
      preflightResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      preflightResponse.headers.set('Access-Control-Allow-Credentials', 'true')
      preflightResponse.headers.set('Access-Control-Max-Age', '86400')
    }

    return preflightResponse
  }

  // 2. Admin route guard (optimistic check; full JWT validation happens in Server Components/APIs)
  if (pathname.startsWith('/admin') && !pathname.endsWith('/login')) {
    const sessionCookie = request.cookies.get('lrr_admin_session')?.value
    if (!sessionCookie) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }

  const response = NextResponse.next()

  // 3. Unified Security Headers
  for (const { key, value } of getSecurityHeaders(isDev)) {
    response.headers.set(key, value)
  }

  // 4. CORS headers on API responses
  if (pathname.startsWith('/api/')) {
    if (origin && isOriginAllowed(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin)
      response.headers.set('Access-Control-Allow-Credentials', 'true')
    }
    response.headers.set('Vary', 'Origin')
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|icons/|assets/|manifest\\.json|sw\\.js).*)',
  ],
}
