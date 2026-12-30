---
titulo: "Módulo API, Seguridad y WhatsApp"
tipo_nota: modulo
capa: backend
riesgo: medio
estado: activo
archivos_clave:
  - "src/proxy.ts"
  - "src/lib/auth/session.ts"
  - "src/lib/security/cors.ts"
  - "src/lib/security/csp.ts"
  - "src/lib/validators/schemas.ts"
  - "src/lib/whatsapp/service.ts"
  - "src/app/api/pedidos/route.ts"
lineas_aprox: 3200
actualizado: 2026-12-23
tags:
  - atlas/modulo
---

# Módulo API, Seguridad y WhatsApp

## Responsabilidad
Concentra los **24 API Route Handlers** de Next.js 16, el middleware/proxy unificado (`src/proxy.ts`) con rate limit, CSP, CORS y guard de admin, autenticación JWT `HS256` (`jose`), correos transaccionales (`Resend`) y la integración omnicanal de WhatsApp (`evolution.ts` y `meta.ts`).

## Superficie de endpoints (24 rutas)
- **Auth & Admin (4):** `/api/auth/login`, `/api/auth/logout`, `/api/admin/summary`, `/api/admin/usuarios`.
- **Negocio (13):** `/api/clientes`, `/api/cupones`, `/api/dashboard`, `/api/estado`, `/api/facturas`, `/api/historial`, `/api/pedidos`, `/api/pedidos/tracking`, `/api/pedidos/[id]`, `/api/productos`, `/api/proveedores`, `/api/rentabilidad`, `/api/resenas`.
- **WhatsApp Center (7):** `/api/whatsapp/{config,connection,groups,messages,send,templates,webhook}`.

## Hallazgos asociados
- [[ERR-001-RateLimit-Proxy-FailOpen-Sin-Alerta]]
- [[ERR-002-Consulta-Estado-Publico-Solo-Por-Telefono]]
- [[AGES-002-Sin-Suite-De-Tests-Automatizados]]
