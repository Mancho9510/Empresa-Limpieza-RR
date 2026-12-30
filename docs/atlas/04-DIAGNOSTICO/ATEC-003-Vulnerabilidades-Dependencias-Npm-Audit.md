---
id: "ATEC-003"
titulo: "42 vulnerabilidades detectadas por npm audit (3 críticas, 10 altas)"
tipo: atasco-tecnico
severidad: alta
estado: detectado
origen: auditoria-codigo
flujo_afectado: "[[Flujo-02-Checkout-Pedido-y-Notificaciones]]"
modulo: "[[Modulo-API-Seguridad-y-WhatsApp]]"
archivos:
  - "package.json"
  - "package-lock.json"
impacto_usuario: "Dependencias directas y transitivas con fallos conocidos (incluyendo críticas en next, @sentry/nextjs y cross-spawn) aumentan la superficie de ataque en build y runtime."
fecha_detectado: 2026-12-30
tags:
  - atlas/hallazgo
  - atlas/atasco-tecnico
---

# ATEC-003 — 42 vulnerabilidades detectadas por `npm audit`

> [!warning] Hallazgo de mantenimiento y cadena de suministro
> Durante la instalación de Vitest (`2026-12-30`), `npm audit` reportó **42 vulnerabilidades** en el árbol actual de dependencias (con `fixAvailable: true` en todos los paquetes críticos y altos listados).

## Evidencia verificada (`npm audit --json`)
- **Resumen global:** `critical: 3`, `high: 10`, `moderate: 28`, `low: 1`, `total: 42`.
- **Directas críticas/altas:**
  - `next` (`critical`, `fixAvailable: true`)
  - `@sentry/nextjs` (`critical`, `fixAvailable: true`)
  - `zod` (`high`, `fixAvailable: true`)
- **Transitivas críticas/altas:**
  - `cross-spawn` (`critical`)
  - `brace-expansion`, `browserslist`, `dompurify`, `es-toolkit`, `fast-uri`, `js-yaml`, `postcss`, `sharp`, `ws` (`high`).

## Solución propuesta
1. Revisar `npm audit` completo y actualizar primero en rama dedicada `next`, `@sentry/nextjs` y `zod` a versiones parcheadas compatibles (evitar `npm audit fix --force` a ciegas por cambios mayores).
2. Reevaluar vulnerabilidades transitivas residuales tras el upgrade principal.

## Criterio de verificación
- `npm audit --omit=dev` sin vulnerabilidades `critical` ni `high`, y `npm test`, `npm run lint` y `npm run build` en verde.
