---
id: "AGES-005"
titulo: "Configurar accesos multi-cuenta en Supabase, Vercel, Render y GitHub"
tipo: atasco-gestion
severidad: media
estado: detectado
origen: manual
flujo_afectado: "[[Flujo-04-Panel-Admin-y-WhatsApp-Center]]"
modulo: "[[Modulo-Datos-Supabase-y-Redis]]"
archivos:
  - ".env.example"
  - ".mcp.json"
  - "vercel.json"
impacto_usuario: "Sin acceso unificado a los proyectos externos (Limpieza RR, WJG, Tienda del Abuelo), las auditorías de BD, despliegues y logs requieren pasos manuales en cada consola."
fecha_detectado: 2026-12-30
tags:
  - atlas/hallazgo
  - atlas/atasco-gestion
---

# AGES-005 — Accesos multi-cuenta en Supabase, Vercel, Render y GitHub

> [!note] Seguimiento operativo entre cuenta personal y repositorios propios
> Algunos proyectos (`wjg`, `tienda-del-abuelo`) viven en sus propios repositorios/cuentas, mientras la mayoría se gestiona desde la cuenta personal.

## Checklist de configuración segura (nunca pegar secretos en chat)
- [ ] **Supabase:** invitar `german.951026@gmail.com` como miembro/admin a los proyectos/organizaciones de `Limpieza RR` y `Tienda del Abuelo` (hoy el MCP solo lista `WJGeeks3d`). Alternativa aislada: PAT con alcance por proyecto o ejecutar SQL desde `supabase/migrations/`.
- [ ] **Vercel:** completar sign-in en el plugin `vercel-plugin` de Antigravity y vincular cada repo con `vercel link`.
- [ ] **Render:** instalar y autenticar Render CLI (`render login`) o configurar `RENDER_API_KEY` solo en entorno local (nunca en Git) para revisar servicios/logs de gateways externos.
- [ ] **GitHub multi-repo (`wjg`, `tienda-del-abuelo`):** agregar la cuenta personal como colaboradora para trabajar con SSH o `gh` sin cambiar sesiones por carpeta.

## Criterio de verificación
- El agente puede consultar el proyecto correcto en Supabase MCP y revisar logs/env vars en Vercel sin depender de capturas manuales.
