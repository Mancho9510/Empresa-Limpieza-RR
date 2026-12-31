---
id: "AGES-004"
titulo: "Dependencia de un único número de WhatsApp sin canal alterno"
tipo: atasco-gestion
severidad: alta
estado: detectado
origen: manual
flujo_afectado: "[[Flujo-04-Panel-Admin-y-WhatsApp-Center]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "src/lib/config/brand.ts"
  - "src/components/ui/WhatsAppFab.tsx"
  - "src/app/checkout/success/page.tsx"
  - "src/lib/whatsapp/service.ts"
impacto_usuario: "Si Meta suspende o retira el número principal de la empresa, los clientes pierden el canal de confirmación de pedidos, envío de comprobantes y soporte directo."
fecha_detectado: 2026-12-30
tags:
  - atlas/hallazgo
  - atlas/atasco-gestion
---

# AGES-004 — Dependencia de un único número de WhatsApp sin canal alterno

> [!warning] Riesgo operativo de punto único de fallo
> Hoy la confirmación poscompra (`checkout/success`), el botón flotante de soporte (`WhatsAppFab`) y las notificaciones dependen de un único número (`WA_NUMBER` en `src/lib/config/brand.ts`) y del conector Evolution API no oficial (propenso a suspensiones de línea por Meta).

## Contexto técnico verificado (2026)
- WhatsApp / WhatsApp Business **sí** ofrece `@usernames` (y `BSUID` en la API oficial para identificar clientes sin exponer teléfono), pero **Meta sigue exigiendo un número telefónico válido para registrar la cuenta** (no existe alta solo con `@nick` o correo).

## Opciones recomendadas
1. **Canal oficial WhatsApp Cloud API** (ya existe adaptador `src/lib/whatsapp/providers/meta.ts`) usando una línea empresarial fija/virtual dedicada + reservar `@username` de marca.
2. **Canal alterno 100% por `@nick` sin teléfono:** Telegram (`@usuario` + Bot API oficial gratuita) para soporte y alertas internas de domicilios/pagos.
3. **Flujo independiente de mensajería:** subida directa de comprobante de pago en `/checkout/success` o `/pedidos` (Supabase Storage privado) + notificaciones por correo (Resend ya activo) y/o Instagram DM (`@usuario`).
4. Centralizar el canal/número activo en base de datos editable desde `/admin` para poder rotarlo sin redesplegar.

## Criterio de verificación
- La tienda mantiene al menos un canal de soporte/confirmación operativo sin depender exclusivamente de una línea personal en Evolution API.

## Avance (2026-12-30)
- Implementada bandera `NEXT_PUBLIC_WA_ENABLED` en `src/lib/config/brand.ts` (en `false` en `.env.local` y `.env.example`) y eliminado el fallback hardcodeado del número antiguo.
- Cuando `WA_ENABLED === false`, el storefront, `checkout/success`, `Footer`, `Contact`, `error`, `not-found`, correos (`InvoiceEmail.ts`) y recibos PDF (`pdfGenerator.ts`) ocultan automáticamente WhatsApp empresarial y muestran soporte por correo (`PUBLIC_SUPPORT_EMAIL`) y `/pedidos`.
- Permanece `estado: detectado` hasta adquirir la línea empresarial y activar Meta Cloud API.
