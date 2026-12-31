---
titulo: "Observabilidad y Producción — Limpieza RR v2"
tipo_nota: produccion
entorno: produccion
actualizado: 2026-12-30
tags:
  - atlas/produccion
---

# Observabilidad y Producción — Limpieza RR v2

## Stack de observabilidad YA activo
- **Healthcheck (`GET /api/health`):** `src/app/api/health/route.ts` — reporta sin secretos `checks.ratelimit.configured`, `checks.supabase.configured` y `checks.sentry.configured` (devuelve `status: "degraded"` en producción si falta Upstash).
- **Sentry (`@sentry/nextjs`):**
  - Servidor / Edge: `src/instrumentation.ts` (`tracesSampleRate: 0.1` en prod, `sendDefaultPii: false`).
  - Cliente: `src/instrumentation-client.ts` (`replayIntegration`, `replaysSessionSampleRate: 0.05`, `replaysOnErrorSampleRate: 1.0`, `onRouterTransitionStart`).
  - Error boundaries: `src/app/error.tsx` y `src/app/global-error.tsx`.
  - Túnel protegido con rate limit en `src/proxy.ts` (`/monitoring`).
- **Vercel Speed Insights:** `@vercel/speed-insights`.
- **Upstash Redis / Ratelimit:** `src/lib/ratelimit.ts` + `src/lib/redis.ts` con alertas estructuradas `[ratelimit] fail-open` y `Sentry.captureException` muestreado (`proxy` 20/10s, `orderRateLimit` 50/1h, `loginRateLimit` 5/15m).
- **Email & WhatsApp:** Resend (`InvoiceEmail.ts`) + proveedores Meta/Evolution (temporalmente en pausa vía `NEXT_PUBLIC_WA_ENABLED=false` hasta activar línea empresarial en Meta Cloud API).

## Variables críticas de entorno (sin secretos)
- `SESSION_SECRET` (obligatoria en producción para JWT `HS256`)
- `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`
- `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_EMAIL`
- `NEXT_PUBLIC_WA_ENABLED=false` (mientras no exista línea nueva), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_PAYMENT_ACCOUNT`
- `WHATSAPP_WEBHOOK_SECRET` y/o `META_APP_SECRET` (obligatorios para que `/api/whatsapp/webhook` no responda `503` en producción)
- Credenciales de Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)

## Checklist de incidente y seguimiento
1. Consultar `GET /api/health` y verificar `status: "ok"` (`ratelimit`, `supabase`, `sentry`).
2. Revisar Issues y Session Replays en **Sentry** (filtrando por `/api/pedidos` o `/admin`).
3. Comprobar variables pendientes en [[AGES-003-Verificar-Sentry-DSN-Y-Secretos-Webhook-En-Produccion]] y accesos multi-cuenta en [[AGES-005-Accesos-Multi-Cuenta-Supabase-Vercel-Render-Y-GitHub]].
4. Registrar cualquier incidente nuevo en `04-DIAGNOSTICO/` con `origen: produccion-sentry` y correr `node D:\AtlasMaster\kit\atlas-sync.mjs`.
