---
titulo: "Flujo 02 — Checkout, Pedido y Notificaciones"
tipo_nota: flujo
rol: cliente
salud: atencion
friccion: media
rutas_principales:
  - "/checkout"
  - "/checkout/success"
  - "/api/pedidos"
actualizado: 2026-12-23
tags:
  - atlas/flujo
---

# Flujo 02 — Checkout, Pedido y Notificaciones

## Resumen
El cliente confirma su pedido en `/checkout`. El backend (`POST /api/pedidos`) aplica rate limiting en Upstash Redis, recalcula precios y congela costos reales desde Supabase (sin confiar en los montos del cliente), valida cupones en servidor y dispara en segundo plano (`after()`) correos vía Resend y automatizaciones de WhatsApp.

## Diagrama de recorrido

```mermaid
flowchart TD
    A["Cliente completa /checkout"] --> B["POST /api/pedidos"]
    B --> C["orderRateLimit (Upstash 50/h)"]
    C --> D["Validación Zod (PedidoSchema)"]
    D --> E["createOrderInternal(): recalcula precios/costos y cupón en BD"]
    E --> F["Inserta pedido en Supabase"]
    F --> G["after(): Resend InvoiceEmail + triggerOrderWhatsAppAutomation"]
    F --> H["Redirige a /checkout/success"]
```

## Paso a paso y mapeo técnico

| Paso | Qué ve el usuario | Archivo / Componente | API / Sistema | Datos / Tabla |
| --- | --- | --- | --- | --- |
| 1 | Formulario de envío y cupón | `src/app/checkout/page.tsx` | `src/lib/validators/schemas.ts` | Carrito cliente |
| 2 | Control de abuso | `src/proxy.ts`, `src/lib/ratelimit.ts` | Upstash Redis | Sliding window |
| 3 | Creación segura del pedido | `src/app/api/pedidos/route.ts` | `createOrderInternal()` | `productos`, `cupones`, `pedidos` |
| 4 | Correo factura | `src/lib/emails/InvoiceEmail.ts` | Resend (`after()`) | — |
| 5 | Notificación WhatsApp | `src/lib/whatsapp/service.ts` | Evolution / Meta | Tablas WhatsApp |
| 6 | Confirmación visual | `src/app/checkout/success/page.tsx` | — | Estado de pedido |

## Riesgos y hallazgos vinculados
- [[ERR-001-RateLimit-Proxy-FailOpen-Sin-Alerta]] — Si Upstash falla o faltan variables, el rate limit se omite en silencio.
- [[AGES-002-Sin-Suite-De-Tests-Automatizados]] — La lógica crítica de precios, cupones y stock carece de tests automatizados.
