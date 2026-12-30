---
titulo: "Flujo 01 — Catálogo y Carrito"
tipo_nota: flujo
rol: cliente
salud: saludable
friccion: baja
rutas_principales:
  - "/"
  - "/api/productos"
actualizado: 2026-12-23
tags:
  - atlas/flujo
---

# Flujo 01 — Catálogo y Carrito

## Resumen
El cliente navega el catálogo de productos de Limpieza RR, consulta precios/categorías, guarda favoritos y arma su carrito persistido en cliente, con soporte PWA instalable (`manifest.json` + `sw.js`).

## Diagrama de recorrido

```mermaid
flowchart TD
    A["Cliente abre /"] --> B["GET /api/productos"]
    B --> C["Renderiza catálogo y categorías"]
    C --> D["Agregar favorito (favorites-store)"]
    C --> E["Agregar al carrito (cart-store.tsx)"]
    E --> F["Ir a /checkout (Flujo 02)"]
```

## Paso a paso y mapeo técnico

| Paso | Qué ve el usuario | Archivo / Componente | API / Sistema | Datos / Tabla |
| --- | --- | --- | --- | --- |
| 1 | Portada y catálogo | `src/app/page.tsx` | `GET /api/productos` | `productos` |
| 2 | Carrito de compras | `src/lib/store/cart-store.tsx` | Estado cliente | `localStorage` |
| 3 | Favoritos | `src/lib/store/favorites-store.ts` / `.tsx` | Estado cliente | `localStorage` |
| 4 | Soporte PWA | `public/manifest.json`, `public/sw.js` | Service Worker | Caché estática |

## Riesgos y hallazgos vinculados
- [[ATEC-001-Store-Duplicado-Favorites-ts-y-tsx]] — Coexisten `favorites-store.ts` y `favorites-store.tsx` con riesgo de imports inconsistentes.
- [[AUX-001-Sin-ErrorBoundary-Ni-NotFound-Personalizados]] — No hay `error.tsx` ni `not-found.tsx` personalizados para fallos de carga o rutas rotas.
