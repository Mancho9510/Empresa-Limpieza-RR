---
id: "AGES-002"
titulo: "Sin suite de tests automatizados en package.json"
tipo: atasco-gestion
severidad: alta
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-02-Checkout-Pedido-y-Notificaciones]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "package.json"
  - "src/app/api/pedidos/route.ts"
  - "src/lib/auth/session.ts"
impacto_usuario: "Cambios en recálculo de precios, validación de cupones, permisos admin/superadmin o cálculos de rentabilidad pueden romperse sin detección previa."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/atasco-gestion
---

# AGES-002 — Sin suite de tests automatizados

> [!warning] Brecha de calidad frente a `paramibebe` y `WJG`
> Tanto `paramibebe` (39 tests Vitest) como `WJG` cuentan con pruebas automatizadas; `limpieza-rr-v2` solo tiene `dev`, `build`, `start` y `lint` en `package.json`.

## Solución propuesta
1. Añadir `vitest` y crear tests unitarios prioritarios para:
   - Recálculo de subtotal/descuentos y cupones (`POST /api/pedidos`)
   - Validación JWT y roles `admin` vs `superadmin` (`src/lib/auth/session.ts`)
   - Sanitización de búsqueda PostgREST y esquemas Zod (`src/lib/validators/schemas.ts`)

## Criterio de verificación
- `npm test` ejecutándose en verde con cobertura sobre checkout y autenticación.

## Resolución (2026-12-30)
- Instalado `vitest@^4.0.0` (compatible con `@types/node@20`), creado `vitest.config.ts` y añadidos scripts `test` y `test:watch` en `package.json`.
- Suites creadas en `src/__tests__/`: `pricing.test.ts` (8 tests), `session.test.ts` (3 tests) y `security-and-schemas.test.ts` (11 tests).
- Verificado con `npm test` → **3/3 archivos, 22/22 tests en verde** (1.77s).
