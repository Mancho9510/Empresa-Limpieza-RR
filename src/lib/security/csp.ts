/**
 * Unified Content-Security-Policy & Security Headers — Limpieza RR (SSOT)
 * Imported by both next.config.ts and src/proxy.ts (no 'server-only').
 */

export function buildCSP(isDev: boolean): string {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://*.supabase.co'
  const supabaseWss = supabaseUrl.startsWith('https://')
    ? supabaseUrl.replace('https://', 'wss://')
    : 'wss://*.supabase.co'

  const directives = [
    `default-src 'self'`,
    `script-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://va.vercel-scripts.com https://*.vercel-scripts.com https://vercel.live${isDev ? " 'unsafe-eval'" : ''} 'unsafe-inline'`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com`,
    `img-src 'self' data: blob: https://drive.google.com https://lh3.googleusercontent.com https://*.googleusercontent.com https://*.supabase.co ${supabaseUrl} https://www.google-analytics.com`,
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co ${supabaseUrl} ${supabaseWss} https://*.sentry.io https://www.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://va.vercel-scripts.com https://*.vercel-scripts.com https://vercel.live https://*.vercel.app`,
    `worker-src 'self' blob:`,
    `frame-src 'none'`,
    `frame-ancestors 'none'`,
    `media-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
  ]

  return directives.join('; ')
}

export function getSecurityHeaders(isDev: boolean): Array<{ key: string; value: string }> {
  return [
    {
      key: 'Content-Security-Policy',
      value: buildCSP(isDev),
    },
    {
      key: 'X-DNS-Prefetch-Control',
      value: 'on',
    },
    {
      key: 'X-Content-Type-Options',
      value: 'nosniff',
    },
    {
      key: 'X-Frame-Options',
      value: 'DENY',
    },
    {
      key: 'X-XSS-Protection',
      value: '1; mode=block',
    },
    {
      key: 'Referrer-Policy',
      value: 'strict-origin-when-cross-origin',
    },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(self)',
    },
    ...(isDev
      ? []
      : [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ]),
  ]
}
