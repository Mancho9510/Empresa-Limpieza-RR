import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google'
import ClientShell from '@/components/ClientShell'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { BRAND_NAME, SITE_URL } from '@/lib/config/brand'
import './globals.css'

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const body = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0D9488' },
    { media: '(prefers-color-scheme: dark)', color: '#080D0C' },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BRAND_NAME} — Productos de Limpieza Premium`,
    template: `%s | ${BRAND_NAME}`,
  },
  description:
    'Productos de limpieza premium para tu hogar. Desengrasantes, multiusos, ambientadores y más. Entregas en Bogotá. Más de 500 clientes satisfechos.',
  keywords: [
    'productos de limpieza',
    'limpieza premium',
    'desengrasante',
    'multiusos',
    'ambientador',
    'Colombia',
    'Bogotá',
    'envío domicilio',
    'productos aseo Bogotá',
  ],
  authors: [{ name: BRAND_NAME }],
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    shortcut: '/icons/icon-192.png',
  },
  openGraph: {
    type: 'website',
    locale: 'es_CO',
    siteName: BRAND_NAME,
    title: `${BRAND_NAME} — Productos de Limpieza Premium`,
    description: 'Calidad, frescura y resultados garantizados. Entregas en toda Bogotá.',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND_NAME} — Premium`,
    description: 'Productos de limpieza premium para tu hogar.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('lrr-theme') ||
                  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                document.documentElement.setAttribute('data-theme', t);
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body>
        <ClientShell>{children}</ClientShell>
        <SpeedInsights />
      </body>
    </html>
  )
}
