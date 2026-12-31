---
id: "AGES-003"
titulo: "Verificar SENTRY_DSN y secretos de webhook WhatsApp en producción"
tipo: atasco-gestion
severidad: media
estado: detectado
origen: auditoria-codigo
flujo_afectado: "[[Flujo-04-Panel-Admin-y-WhatsApp-Center]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "src/app/api/health/route.ts"
  - "src/app/api/whatsapp/webhook/route.ts"
  - "src/instrumentation.ts"
impacto_usuario: "Sin DSN de Sentry en el entorno activo no se capturan alertas en tiempo real, y sin WHATSAPP_WEBHOOK_SECRET o META_APP_SECRET el webhook responderá 503 (fail-closed) en producción."
fecha_detectado: 2026-12-30
tags:
  - atlas/hallazgo
  - atlas/atasco-gestion
---

# AGES-003 — Verificar `SENTRY_DSN` y secretos de webhook WhatsApp en producción

> [!note] Checklist de variables críticas antes/después del deploy
> Al probar `GET /api/health` en entorno local (`2026-12-30`), `checks.sentry.configured` devolvió `false`. Adicionalmente, tras el hardening de `src/app/api/whatsapp/webhook/route.ts`, en producción el webhook opera en modo **fail-closed (`503`)** si no hay `WHATSAPP_WEBHOOK_SECRET` ni `META_APP_SECRET`.

## Evidencia verificada
- `GET /api/health` (local): `{"ok":true,"status":"ok","checks":{"ratelimit":{"configured":true,"requiredInProduction":true},"supabase":{"configured":true},"sentry":{"configured":false}}}`
- `src/lib/whatsapp/webhook-auth.ts`: retorna `{ authorized: false, status: 503 }` cuando `isProduction === true` y faltan ambos secretos.

## Solución propuesta (checklist Vercel Production)
1. **WhatsApp en pausa (inmediato):** `NEXT_PUBLIC_WA_ENABLED=false` y vaciar `NEXT_PUBLIC_WA_NUMBER` para evitar mostrar/enlazar el número perdido.
2. **Observabilidad y Rate Limit:** confirmar `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`.
3. **Tienda, pagos y correos:** configurar `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_PAYMENT_ACCOUNT`, `ADMIN_EMAIL` y `RESEND_FROM_EMAIL` (dominio verificado en Resend para salir de `onboarding@resend.dev`).
4. **Webhook WhatsApp (al activar Meta Cloud API):** configurar `WHATSAPP_WEBHOOK_SECRET` (en Vercel y/o `/admin/whatsapp`) y/o `META_APP_SECRET` (el webhook opera *fail-closed* `503` si faltan ambos).
5. **Limpieza opcional de legacy:** confirmar que nada externo use `APPS_SCRIPT_URL` ni `ADMIN_KEY` antes de retirarlas.

## Criterio de verificación
- `GET /api/health` en producción devuelve `status: "ok"`, `ratelimit.configured: true` y `sentry.configured: true`.
- `POST /api/whatsapp/webhook` responde `401` sin secreto y `200` con secreto válido (no `503`).
