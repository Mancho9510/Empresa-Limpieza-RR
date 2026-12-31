---
titulo: "Módulo Tienda Pública y PWA"
tipo_nota: modulo
capa: frontend
riesgo: bajo
estado: activo
archivos_clave:
  - "DESIGN.md"
  - "src/app/page.tsx"
  - "src/app/error.tsx"
  - "src/app/not-found.tsx"
  - "src/app/checkout/page.tsx"
  - "src/app/checkout/success/page.tsx"
  - "src/app/pedidos/page.tsx"
  - "src/components/ui/index.ts"
  - "src/lib/config/brand.ts"
  - "src/lib/store/cart-store.tsx"
  - "src/lib/store/favorites-store.ts"
  - "public/sw.js"
lineas_aprox: 1850
actualizado: 2026-12-30
tags:
  - atlas/modulo
---

# Módulo Tienda Pública y PWA

## Responsabilidad
Presenta el catálogo público, carrito persistente, favoritos, flujo de compra (`/checkout`), confirmación y consulta de pedidos (`/pedidos`) con capacidades instalables PWA y sistema de diseño centralizado (`DESIGN.md`).

## Archivos clave y sistema de primitivos
- **Guía de diseño:** `DESIGN.md` (*Esmeralda Crystal + WJG Pro*, temas Light/Dark, tipografía `Bricolage Grotesque` / `Plus Jakarta Sans`, `.tabular-nums`).
- **Primitivos centralizados (`src/components/ui/primitives/` y `src/components/ui/index.ts`):**
  - Acciones: `LrrButton`, `LrrLinkButton`, `LrrIconButton`.
  - Superficies/Feedback: `LrrCard` (Server/Client, prop `as`), `LrrStatCard`, `LrrBadge`, `LrrAlert`, `LrrEmptyState`, `LrrSkeleton`.
  - Datos/Controles: `LrrList`, `LrrListItem`, `LrrTable`, `LrrSearchInput`, `LrrTextInput`, `LrrTextArea`, `LrrNumberInput`, `LrrSwitch`, `LrrTabs`, `LrrSectionHeader`, `LrrModal`, `LrrConfirmModal`, `LrrSelect`.
- **Rutas y resiliencia:** `src/app/page.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/checkout/page.tsx`, `src/app/checkout/success/page.tsx`, `src/app/pedidos/page.tsx`.
- **Configuración de marca y canal:** `src/lib/config/brand.ts` (bandera `WA_ENABLED` para pausar WhatsApp empresarial y mostrar soporte por correo/`/pedidos` sin exponer líneas retiradas).
- **Estado y PWA:** `src/lib/store/cart-store.tsx`, `src/lib/store/favorites-store.ts` (unificado), `src/lib/store/api-client.ts`, `public/manifest.json`, `public/sw.js`.

## Hallazgos asociados
- [[ATEC-001-Store-Duplicado-Favorites-ts-y-tsx]] *(resuelto)*
- [[AUX-001-Sin-ErrorBoundary-Ni-NotFound-Personalizados]] *(resuelto)*
- [[AGES-004-Dependencia-Unico-Numero-WhatsApp-Sin-Canal-Alterno]] *(mitigado con `WA_ENABLED=false`)*
