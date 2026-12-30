import { getRateLimitStatus, warnMissingRateLimitConfig } from '@/lib/ratelimit'

export const dynamic = 'force-dynamic'

/**
 * GET /api/health
 * Healthcheck ligero sin exponer secretos ni valores de variables de entorno.
 */
export async function GET() {
  const ratelimit = getRateLimitStatus()
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
  const sentryConfigured = Boolean(
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  )

  const isProd = process.env.NODE_ENV === 'production'
  if (isProd && !ratelimit.configured) {
    warnMissingRateLimitConfig('health')
  }

  const isDegraded = isProd && !ratelimit.configured

  return Response.json({
    ok: true,
    status: isDegraded ? 'degraded' : 'ok',
    checks: {
      ratelimit: {
        configured: ratelimit.configured,
        requiredInProduction: true,
      },
      supabase: {
        configured: supabaseConfigured,
      },
      sentry: {
        configured: sentryConfigured,
      },
    },
    timestamp: new Date().toISOString(),
  })
}
