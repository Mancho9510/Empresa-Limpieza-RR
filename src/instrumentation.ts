import * as Sentry from '@sentry/nextjs'

export function register() {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  if (!dsn) return

  const tracesSampleRate = process.env.NODE_ENV === 'production' ? 0.1 : 1.0

  if (process.env.NEXT_RUNTIME === 'nodejs' || process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init({
      dsn,
      tracesSampleRate,
      enableLogs: process.env.NODE_ENV !== 'production',
      sendDefaultPii: false,
    })
  }
}
