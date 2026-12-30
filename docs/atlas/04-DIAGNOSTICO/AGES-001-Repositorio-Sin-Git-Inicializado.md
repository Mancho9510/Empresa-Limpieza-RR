---
id: "AGES-001"
titulo: "Repositorio sin Git inicializado en C:\\Projects\\limpieza-rr-v2"
tipo: atasco-gestion
severidad: critica
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-04-Panel-Admin-y-WhatsApp-Center]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "C:\\Projects\\limpieza-rr-v2\\.gitignore"
impacto_usuario: "Sin control de versiones no hay historial de cambios, ramas ni rollback seguro ante errores en una tienda que ya opera en producción."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/atasco-gestion
---

# AGES-001 — Repositorio sin Git inicializado (falso positivo resuelto)

> [!success] Verificado fuera de sandbox — Git sí está activo
> Durante la primera auditoría dentro del sandbox no era visible la carpeta `.git`. Al verificar directamente fuera del sandbox se confirmó que `C:\Projects\limpieza-rr-v2\.git` **sí existe** y está conectado a GitHub.

## Evidencia verificada
- `Test-Path 'C:\Projects\limpieza-rr-v2\.git'` → `True`
- Rama actual: `main...origin/main`
- Remoto: `git@github.com:Mancho9510/Empresa-Limpieza-RR.git`
- Último commit: `c6fe99d cambios para publicar en render`
- Nota: quedan 6 archivos locales de WhatsApp/API (`WhatsAppClient.tsx`, `connection/route.ts`, `api-client.ts`, `evolution.ts`, `types.ts`, `whatsapp-render-setup.md`) con cambios sin commit pendientes de revisar.
