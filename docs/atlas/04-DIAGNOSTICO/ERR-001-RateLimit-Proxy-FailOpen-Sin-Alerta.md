---
id: "ERR-001"
titulo: "Rate limit en proxy.ts hace fail-open silencioso sin reportar a Sentry"
tipo: error
severidad: media
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-02-Checkout-Pedido-y-Notificaciones]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "src/proxy.ts"
  - "src/lib/ratelimit.ts"
impacto_usuario: "Si Upstash Redis falla o faltan sus variables de entorno, el rate limit de /api/ y /monitoring se desactiva sin generar ninguna alerta."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/error
---

# ERR-001 — Rate limit en `proxy.ts` hace fail-open silencioso

> [!warning] Punto ciego de seguridad y disponibilidad
> `src/proxy.ts` (L32–46) envuelve `ratelimit.limit(...)` en un `try { ... } catch {}` completamente vacío, y tanto `proxy.ts` como `src/lib/ratelimit.ts` desactivan silenciosamente el control si `UPSTASH_REDIS_REST_URL` o `UPSTASH_REDIS_REST_TOKEN` no están definidas.

## Evidencia en código
- `src/proxy.ts` (L43–45): `catch { // Fail-open if Redis is temporarily unavailable }`
- `src/lib/ratelimit.ts` (L4–10): `export const orderRateLimit = redis ? new Ratelimit(...) : null`

## Solución propuesta
1. En el `catch` de `proxy.ts`, emitir un `console.warn` estructurado y/o `Sentry.captureException` muestreado para detectar caídas de Redis.
2. En el arranque o healthcheck, verificar que las variables de Upstash estén configuradas en producción.

## Criterio de verificación
- Simular error de Redis en dev/staging y confirmar que el fallo queda visible en logs/Sentry mientras mantiene disponibilidad controlada.

## Resolución (2026-12-30)
- **Cambios aplicados:**
  - `src/lib/redis.ts`: exige **ambas** variables (`UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`) y exporta `isUpstashConfigured`.
  - `src/lib/ratelimit.ts`: centraliza `getClientIp()`, `getRateLimitStatus()`, `reportRateLimitFailOpen()` (log estructurado `[ratelimit] fail-open` + `Sentry.captureException` con cooldown de 60 s por `scope`) y `warnMissingRateLimitConfig()` (aviso único por proceso/cold-start y `Sentry.captureMessage` en producción).
  - `src/proxy.ts`: reutiliza el cliente `redis` centralizado y reemplaza el `catch {}` vacío por `reportRateLimitFailOpen('proxy', error, { namespace, pathname })` + `warnMissingRateLimitConfig('proxy')`.
  - `src/app/api/pedidos/route.ts` y `src/app/api/resenas/route.ts`: homologados con `getClientIp()`, `reportRateLimitFailOpen()` y `warnMissingRateLimitConfig()`.
  - `src/app/api/health/route.ts`: healthcheck ligero `GET /api/health` que informa el estado de `ratelimit`, `supabase` y `sentry` sin exponer secretos (marca `status: "degraded"` en producción si falta Upstash).
- **Evidencia de verificación:**
  - `npm run lint` → 0 errores (3 warnings preexistentes en `scripts/`).
  - `npm run build` → compilado y tipado OK en Next.js 16.2.2 (`ƒ Proxy (Middleware)` y `ƒ /api/health`).
  - Simulación de fallo de Redis (`UPSTASH_REDIS_REST_URL=http://127.0.0.1:1`, `next start -p 3099`, petición a `/api/health`) → HTTP `200` (disponibilidad controlada) y en stderr: `[ratelimit] fail-open {"scope":"proxy","namespace":"api","pathname":"/api/health","error":"fetch failed"}`.
  - Nota adicional detectada en `/api/health`: `sentry.configured` resultó `false` en entorno local (`.env.local` no define `SENTRY_DSN`/`NEXT_PUBLIC_SENTRY_DSN`); verificar en producción (Vercel).
