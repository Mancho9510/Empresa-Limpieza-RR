---
titulo: "Módulo Tienda Pública y PWA"
tipo_nota: modulo
capa: frontend
riesgo: bajo
estado: activo
archivos_clave:
  - "src/app/page.tsx"
  - "src/app/checkout/page.tsx"
  - "src/app/checkout/success/page.tsx"
  - "src/app/pedidos/page.tsx"
  - "src/lib/store/cart-store.tsx"
  - "public/sw.js"
lineas_aprox: 1800
actualizado: 2026-12-23
tags:
  - atlas/modulo
---

# Módulo Tienda Pública y PWA

## Responsabilidad
Presenta el catálogo público, carrito persistente, favoritos, flujo de compra (`/checkout`), confirmación y consulta de pedidos (`/pedidos`) con capacidades instalables PWA.

## Archivos clave
- `src/app/page.tsx`, `src/app/checkout/page.tsx`, `src/app/checkout/success/page.tsx`, `src/app/pedidos/page.tsx`
- `src/lib/store/cart-store.tsx`, `src/lib/store/api-client.ts`
- `src/lib/store/favorites-store.ts` y `src/lib/store/favorites-store.tsx` *(duplicado)*
- `public/manifest.json`, `public/sw.js`

## Hallazgos asociados
- [[ATEC-001-Store-Duplicado-Favorites-ts-y-tsx]]
- [[AUX-001-Sin-ErrorBoundary-Ni-NotFound-Personalizados]]
