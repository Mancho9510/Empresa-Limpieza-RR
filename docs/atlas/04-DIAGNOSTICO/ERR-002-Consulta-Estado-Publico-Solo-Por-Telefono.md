---
id: "ERR-002"
titulo: "GET /api/estado expone el último pedido consultando solo por teléfono"
tipo: error
severidad: media
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-03-Seguimiento-y-Resenas]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "src/app/api/estado/route.ts"
impacto_usuario: "Cualquier persona que conozca o adivine un número telefónico puede consultar productos, total, estado de pago y envío del último pedido de ese cliente."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/error
---

# ERR-002 — `GET /api/estado` expone el último pedido solo por teléfono

> [!warning] Exposición moderada de información de pedido
> El endpoint público `GET /api/estado?telefono=XXX` utiliza `createAdminClient()` y devuelve `id, fecha, productos, total, estado_pago, estado_envio` únicamente validando un regex de 7 a 15 dígitos.

## Evidencia en código
- `src/app/api/estado/route.ts` (L19–26): `.from('pedidos').select('id, fecha, productos, total, estado_pago, estado_envio').eq('telefono', telefono)`.

## Solución propuesta
1. Exigir un segundo factor ligero (ej. código de pedido / últimos 4 caracteres del ID) o un enlace con token firmado en el mensaje de WhatsApp/correo de confirmación.
2. En caso de mantener búsqueda solo por teléfono, omitir `productos` y `total` y devolver únicamente el estado general.

## Criterio de verificación
- Una consulta solo con teléfono no debe exponer el detalle completo de compra de terceros.

## Resolución (2026-12-30)
- `src/lib/orders/pricing.ts`: helper `parseOrderCode()` (acepta `42`, `#42`, `LRR-00042`).
- `src/app/api/estado/route.ts`: solo con teléfono omite `id`, `productos` y `total` (retorna `requires_code: true`); con teléfono + `codigo` entrega el detalle exacto.
- `src/app/api/historial/route.ts` y `src/app/api/pedidos/tracking/route.ts`: exigen teléfono + `codigo` (HTTP `400` si falta o es inválido).
- `src/app/pedidos/PedidosClient.tsx`: formulario actualizado para solicitar teléfono y número de pedido.
- Verificado con `npm test` (tests de `parseOrderCode`), `npm run lint` (0 errores) y `npm run build` (OK).
