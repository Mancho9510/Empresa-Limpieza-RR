import type { NextConfig } from 'next'
import { withSentryConfig } from '@sentry/nextjs/config'
import { getSecurityHeaders } from './src/lib/security/csp'

const isDev = process.env.NODE_ENV === 'development'

const nextConfig: NextConfig = {
  // ═══ Images: Google Drive + Supabase Storage ═══════════════
  images: {
    unoptimized: isDev,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'drive.google.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },

  // ═══ Security & PWA Headers ════════════════════════════════
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: getSecurityHeaders(isDev),
      },
      {
        source: '/manifest.json',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600' },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ]
  },

  // ═══ Redirects: legacy URLs ════════════════════════════════
  async redirects() {
    return [
      {
        source: '/admin.html',
        destination: '/admin',
        permanent: true,
      },
      {
        source: '/index.html',
        destination: '/',
        permanent: true,
      },
    ]
  },
}

export default withSentryConfig(nextConfig, {
  org: 'limpieza-rr',
  project: 'javascript-nextjs',
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring',
  webpack: {
    autoInstrumentMiddleware: false,
    automaticVercelMonitors: true,
    treeshake: {
      removeDebugLogging: true,
    },
  },
})
