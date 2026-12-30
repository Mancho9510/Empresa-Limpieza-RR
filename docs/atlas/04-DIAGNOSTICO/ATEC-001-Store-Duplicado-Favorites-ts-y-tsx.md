---
id: "ATEC-001"
titulo: "Archivo duplicado favorites-store.ts y favorites-store.tsx"
tipo: atasco-tecnico
severidad: media
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-01-Catalogo-y-Carrito]]"
modulo: "[[Modulo-Tienda-Publica-y-PWA]]"
archivos:
  - "src/lib/store/favorites-store.ts"
  - "src/lib/store/favorites-store.tsx"
impacto_usuario: "Riesgo de editar el archivo equivocado o importar versiones distintas del estado de favoritos."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/atasco-tecnico
---

# ATEC-001 — Archivo duplicado `favorites-store.ts` y `favorites-store.tsx`

## Evidencia en disco
- `src/lib/store/favorites-store.ts` — 1,813 bytes
- `src/lib/store/favorites-store.tsx` — 1,849 bytes

## Solución propuesta
1. Buscar todos los imports de `favorites-store` en `src/`.
2. Unificar en un único archivo (preferiblemente `.tsx` si exporta Provider JSX) y eliminar el duplicado.

## Criterio de verificación
- Solo existe un `favorites-store.*` y `npm run build` / `npm run lint` pasan sin errores.

## Resolución (2026-12-30)
- Confirmado que solo `src/components/store/ProductGrid.tsx` importa `@/lib/store/favorites-store` y ningún archivo usa JSX.
- Unificado en `src/lib/store/favorites-store.ts` conservando la coerción segura `String(id)` y eliminado el duplicado `src/lib/store/favorites-store.tsx`.
- Verificado con `npm run lint` (0 errores) y `npm run build` (OK).
