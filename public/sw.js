/* ═══════════════════════════════════════════════════════════
   LIMPIEZA RR — Service Worker v5 (Next.js App Router)
   ═══════════════════════════════════════════════════════════ */

const CACHE_NAME = 'lrr-v5'

function safeClone(response) {
  if (!response) return null
  if (response.bodyUsed) return null
  if (response.type === 'opaque') return null
  if (response.type === 'error') return null
  if (response.status === 0) return null
  try {
    return response.clone()
  } catch {
    return null
  }
}

function cachePut(request, response) {
  const copy = safeClone(response)
  if (!copy) return
  caches
    .open(CACHE_NAME)
    .then((cache) => cache.put(request, copy))
    .catch(() => {})
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['/']).catch(() => {}))
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)

  // Excluir rutas dinámicas, auth, admin y manifiesto
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/monitoring') ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/sw.js' ||
    url.pathname === '/favicon.ico'
  ) {
    return
  }

  // Static Next.js hashed assets: Cache First
  if (url.pathname.startsWith('/_next/static/') && url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached
        return fetch(req).then((res) => {
          if (res.ok) cachePut(req, res)
          return res
        })
      })
    )
    return
  }

  // Google Fonts: Cache First
  if (
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached
        return fetch(req).then((res) => {
          cachePut(req, res)
          return res
        })
      })
    )
    return
  }

  // Navigation (HTML): Network First with root fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) cachePut(req, res)
          return res
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('/')))
    )
  }
})
