---
titulo: "Observabilidad y Producción — Limpieza RR v2"
tipo_nota: produccion
entorno: produccion
actualizado: 2026-12-23
tags:
  - atlas/produccion
---

# Observabilidad y Producción — Limpieza RR v2

## Stack de observabilidad YA activo
- **Sentry (`@sentry/nextjs`):**
  - Servidor / Edge: `src/instrumentation.ts` (`tracesSampleRate: 0.1` en prod, `sendDefaultPii: false`).
  - Cliente: `src/instrumentation-client.ts` (`replayIntegration`, `replaysSessionSampleRate: 0.05`, `replaysOnErrorSampleRate: 1.0`, `onRouterTransitionStart`).
  - Túnel protegido con rate limit en `src/proxy.ts` (`/monitoring`).
- **Vercel Speed Insights:** `@vercel/speed-insights`.
- **Upstash Redis / Ratelimit:** `proxy.ts` (20 req / 10s) + `src/lib/ratelimit.ts` (`orderRateLimit` 50 req / 1h).
- **Email & WhatsApp:** Resend (`InvoiceEmail.ts`) + proveedores Evolution / Meta.

## Variables críticas de entorno (sin secretos)
- `SESSION_SECRET` (obligatoria en producción para JWT `HS256`)
- `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`
- `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN`
- Credenciales de Supabase, Resend y proveedor WhatsApp (Evolution/Meta)

## Checklist de incidente
1. Revisar Issues y Session Replays en **Sentry** (filtrando por `/api/pedidos` o `/admin`).
2. Comprobar que Upstash Redis no esté devolviendo errores silenciados en `proxy.ts` (ver [[ERR-001-RateLimit-Proxy-FailOpen-Sin-Alerta]]).
3. Revisar estado del webhook y cola de mensajes en `/admin/whatsapp`.
4. Registrar el incidente en `04-DIAGNOSTICO/` con `origen: produccion-sentry` y correr `node D:\AtlasMaster\kit\atlas-sync.mjs`.
