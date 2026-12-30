---
titulo: "Flujo 04 — Panel Admin y Centro de WhatsApp"
tipo_nota: flujo
rol: admin
salud: saludable
friccion: baja
rutas_principales:
  - "/admin/login"
  - "/admin/dashboard"
  - "/admin/pedidos"
  - "/admin/rentabilidad"
  - "/admin/whatsapp"
  - "/api/auth/login"
  - "/api/whatsapp/webhook"
actualizado: 2026-12-23
tags:
  - atlas/flujo
---

# Flujo 04 — Panel Admin y Centro de WhatsApp

## Resumen
Panel operativo protegido por JWT stateless `HS256` en cookie `HttpOnly` (`lrr_admin_session`, `sameSite: strict`, 7 días) con verificación optimista en `src/proxy.ts` y validación completa (`requireAdmin` / `requireSuperAdmin`) en cada Route Handler. Incluye gestión de pedidos, inventario, clientes, proveedores, rentabilidad, cupones, reseñas, usuarios y centro de mensajería WhatsApp (Evolution API / Meta Cloud API).

## Diagrama de recorrido

```mermaid
flowchart TD
    A["Admin abre /admin/*"] --> B{"Cookie lrr_admin_session?"}
    B -->|"No"| C["Redirect /admin/login"]
    C --> D["POST /api/auth/login -> JWT HS256 HttpOnly"]
    B -->|"Sí"| E["Server/API valida requireAdmin() / requireSuperAdmin()"]
    D --> E
    E --> F["Dashboard, Pedidos, Inventario, Clientes, Proveedores, Rentabilidad, Cupones, Reseñas, Usuarios"]
    E --> G["WhatsApp Center (/admin/whatsapp)"]
    G --> H["/api/whatsapp/{config,connection,groups,messages,send,templates,webhook}"]
    H --> I["Providers: evolution.ts / meta.ts"]
```

## Paso a paso y mapeo técnico

| Paso | Qué ve el admin | Archivo / Componente | API / Sistema | Datos / Tabla |
| --- | --- | --- | --- | --- |
| 1 | Guard de ruta en Next 16 | `src/proxy.ts` | Cookie `lrr_admin_session` | Upstash + CSP/CORS |
| 2 | Login y sesión JWT | `src/app/admin/login/page.tsx` | `src/lib/auth/session.ts` | `SESSION_SECRET` |
| 3 | Dashboard y rentabilidad | `DashboardClient.tsx`, `RentabilidadClient.tsx` | `/api/dashboard`, `/api/rentabilidad`, `/api/admin/summary` | `pedidos`, `productos`, `clientes` |
| 4 | Operación diaria | `pedidos`, `inventario`, `clientes`, `proveedores`, `cupones`, `resenas`, `usuarios` | `/api/*` correspondientes | Tablas Supabase |
| 5 | Centro WhatsApp | `src/app/admin/whatsapp/page.tsx` | `src/lib/whatsapp/service.ts` | `004_whatsapp_center.sql` |

## Riesgos y hallazgos vinculados
- [[AGES-001-Repositorio-Sin-Git-Inicializado]] — Cualquier cambio en el panel se despliega sin control de versiones local `.git`.
- [[AGES-002-Sin-Suite-De-Tests-Automatizados]] — Cambios en permisos `admin` vs `superadmin` y cálculos de rentabilidad no tienen pruebas automáticas.
