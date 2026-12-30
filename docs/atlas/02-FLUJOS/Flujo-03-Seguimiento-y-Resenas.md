---
titulo: "Flujo 03 — Seguimiento de Pedido, Facturas y Reseñas"
tipo_nota: flujo
rol: cliente
salud: atencion
friccion: media
rutas_principales:
  - "/pedidos"
  - "/api/estado"
  - "/api/pedidos/tracking"
  - "/api/resenas"
  - "/api/facturas"
actualizado: 2026-12-23
tags:
  - atlas/flujo
---

# Flujo 03 — Seguimiento de Pedido, Facturas y Reseñas

## Resumen
Permite a un cliente consultar el estado de su último pedido ingresando su número telefónico, hacer seguimiento, descargar factura en PDF (`pdfGenerator.ts`) y enviar reseñas de satisfacción.

## Diagrama de recorrido

```mermaid
flowchart TD
    A["Cliente abre /pedidos"] --> B["Ingresa teléfono"]
    B --> C["GET /api/estado?telefono=XXX"]
    C --> D["Supabase pedidos (último no archivado)"]
    D --> E["Muestra estado_pago, estado_envio, productos y total"]
    E --> F["Descarga factura (/api/facturas + pdfGenerator.ts)"]
    E --> G["Enviar reseña (POST /api/resenas)"]
```

## Paso a paso y mapeo técnico

| Paso | Qué ve el usuario | Archivo / Componente | API / Sistema | Datos / Tabla |
| --- | --- | --- | --- | --- |
| 1 | Pantalla de consulta | `src/app/pedidos/page.tsx` | `GET /api/estado` | `pedidos` |
| 2 | Tracking extendido | `src/app/api/pedidos/tracking/route.ts` | Supabase admin | `pedidos` |
| 3 | Factura PDF | `src/lib/utils/pdfGenerator.ts` | `GET /api/facturas` | `pedidos` |
| 4 | Reseña cliente | `src/app/api/resenas/route.ts` | Supabase | `resenas` |

## Riesgos y hallazgos vinculados
- [[ERR-002-Consulta-Estado-Publico-Solo-Por-Telefono]] — `/api/estado` devuelve el detalle del último pedido consultando únicamente por teléfono numérico sin código de verificación.
- [[AUX-001-Sin-ErrorBoundary-Ni-NotFound-Personalizados]] — Errores inesperados no muestran pantalla amigable de recuperación.
