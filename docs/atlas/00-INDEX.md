---
titulo: "Atlas — Limpieza RR v2"
proyecto_id: limpieza-rr-v2
tipo_proyecto: web-next
actualizado: 2026-12-30
tags:
  - atlas/index
---

# Atlas — Limpieza RR v2

> [!info] Radiografía rápida del proyecto (auditada en código)
> - **Stack:** Next.js 16.5.3, React 19.2, TypeScript, Tailwind CSS v4, Supabase (SSR + `pg` + RLS hardening `005`), Upstash Redis & Ratelimit, Resend, **Sentry**, Vercel Speed Insights, PWA (`sw.js`), Vitest, `DESIGN.md` + primitivos `Lrr*`.
> - **Tamaño real:** 25 API Route Handlers (incluye `/api/health`), 5 migraciones SQL (`001`–`005`) + `supabase/seed.sql`, 4 suites / 25 tests automatizados (`npm test`).
> - **Observabilidad:** Sentry activo (`instrumentation.ts` / `instrumentation-client.ts` + túnel `/monitoring`), `GET /api/health` y alertas `[ratelimit] fail-open`.
> - **Estado actual:** 0 hallazgos de código abiertos (`ERR-001`, `ERR-002`, `AUX-001`, `ATEC-001`, `ATEC-002`, `ATEC-003`, `AGES-001`, `AGES-002` resueltos). Solo 3 pendientes de gestión externa (`AGES-003` env vars Vercel, `AGES-004` nueva línea WhatsApp Meta API, `AGES-005` accesos multi-cuenta).

## Navegación principal
- 🎨 [[01-MAPA-SISTEMA.canvas|Mapa Visual del Sistema (Canvas)]]
- 📊 [[06-BASES/Tablero-Atascos-y-Errores.base|Tablero de Errores y Atascos (Kanban + Tablas)]]
- 🔀 [[06-BASES/Mapa-Flujos-Usuario.base|Mapa de Flujos del Usuario]]
- ⚙️ [[06-BASES/Inventario-Modulos.base|Inventario de Módulos]]
- 📡 [[05-PRODUCCION/00-Observabilidad-y-Telemetria|Observabilidad y Producción]]

## Flujos documentados
1. [[Flujo-01-Catalogo-y-Carrito|Catálogo y Carrito (Tienda Pública + PWA)]]
2. [[Flujo-02-Checkout-Pedido-y-Notificaciones|Checkout, Pedido y Notificaciones (Email + WhatsApp)]]
3. [[Flujo-03-Seguimiento-y-Resenas|Seguimiento de Pedido, Facturas y Reseñas]]
4. [[Flujo-04-Panel-Admin-y-WhatsApp-Center|Panel Admin y Centro de WhatsApp]]

## Errores y atascos abiertos

![[06-BASES/Tablero-Atascos-y-Errores.base#Abiertos por Severidad]]

## Flujos del usuario

![[06-BASES/Mapa-Flujos-Usuario.base#Flujos del Usuario]]

## Módulos de arquitectura

![[06-BASES/Inventario-Modulos.base#Módulos]]
