---
id: "AUX-001"
titulo: "Ausencia de error.tsx y not-found.tsx personalizados"
tipo: atasco-ux
severidad: media
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-01-Catalogo-y-Carrito]]"
modulo: "[[Modulo-Tienda-Publica-y-PWA]]"
archivos:
  - "src/app/layout.tsx"
impacto_usuario: "Ante un fallo inesperado o enlace inválido, el cliente o admin ve la pantalla genérica de Next.js sin botón de reintento ni canal de soporte WhatsApp."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/atasco-ux
---

# AUX-001 — Ausencia de `error.tsx` y `not-found.tsx` personalizados

> [!note] Oportunidad rápida de UX y telemetría
> A diferencia de `paramibebe`, `src/app/` en `limpieza-rr-v2` no define `error.tsx` ni `not-found.tsx`.

## Solución propuesta
1. Añadir `src/app/error.tsx` conectado a `Sentry.captureException(error)` con botón de reintento y enlace a WhatsApp de atención.
2. Añadir `src/app/not-found.tsx` con navegación clara de regreso al catálogo.

## Criterio de verificación
- Visitar una ruta inexistente o forzar un error muestra la pantalla propia de marca y reporta a Sentry.

## Resolución (2026-12-30)
- Creado `src/app/error.tsx` conectado a `Sentry.captureException(error)` con botones de reintento, regreso al inicio y soporte por WhatsApp (incluye `error.digest` si está disponible).
- Creado `src/app/not-found.tsx` con identidad de marca `Limpieza RR` (`DESIGN.md`), enlaces a `/#productos`, `/pedidos` y WhatsApp.
- Verificado con `npm run lint` (0 errores) y `npm run build` (OK).
