import * as Sentry from '@sentry/nextjs'
import { Ratelimit } from '@upstash/ratelimit'
import { isUpstashConfigured, redis } from './redis'

const FAIL_OPEN_COOLDOWN_MS = 60_000
const lastFailOpenReportByScope = new Map<string, number>()
const warnedMissingConfigScopes = new Set<string>()

export const orderRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(50, '1 h'),
      analytics: true,
    })
  : null

export const loginRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, '15 m'),
      analytics: true,
    })
  : null

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded
  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return '127.0.0.1'
}

export function getRateLimitStatus(): {
  configured: boolean
  provider: 'upstash-redis'
} {
  return {
    configured: isUpstashConfigured,
    provider: 'upstash-redis',
  }
}

export function reportRateLimitFailOpen(
  scope: string,
  error: unknown,
  context?: Record<string, string>
): void {
  const errMessage = error instanceof Error ? error.message : String(error)
  console.warn(
    '[ratelimit] fail-open',
    JSON.stringify({ scope, ...context, error: errMessage })
  )

  const now = Date.now()
  const lastReport = lastFailOpenReportByScope.get(scope) ?? 0
  if (now - lastReport >= FAIL_OPEN_COOLDOWN_MS) {
    lastFailOpenReportByScope.set(scope, now)
    Sentry.captureException(error instanceof Error ? error : new Error(errMessage), {
      level: 'warning',
      tags: { component: 'ratelimit', scope },
      extra: context,
    })
  }
}

export function warnMissingRateLimitConfig(scope: string): void {
  if (isUpstashConfigured || warnedMissingConfigScopes.has(scope)) return
  warnedMissingConfigScopes.add(scope)

  console.warn(
    '[ratelimit] Upstash Redis no configurado; rate limit desactivado',
    JSON.stringify({ scope, env: process.env.NODE_ENV })
  )

  if (process.env.NODE_ENV === 'production') {
    Sentry.captureMessage(
      'Upstash Redis rate limit desactivado en producción (faltan UPSTASH_REDIS_REST_URL o UPSTASH_REDIS_REST_TOKEN)',
      {
        level: 'warning',
        tags: { component: 'ratelimit', scope },
      }
    )
  }
}
