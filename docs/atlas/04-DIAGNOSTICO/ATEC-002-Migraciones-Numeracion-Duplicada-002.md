---
id: "ATEC-002"
titulo: "Migraciones SQL con prefijo 002 duplicado"
tipo: atasco-tecnico
severidad: baja
estado: resuelto
origen: auditoria-codigo
flujo_afectado: "[[Flujo-04-Panel-Admin-y-WhatsApp-Center]]"
modulo: "[[Modulo-Datos-Supabase-y-Redis]]"
archivos:
  - "supabase/migrations/002_rls_policies.sql"
  - "supabase/migrations/002_seed_data.sql"
impacto_usuario: "El orden alfabético/numérico entre RLS y seed data es ambiguo y puede confundir al reproducir la base de datos en un entorno limpio."
fecha_detectado: 2026-12-23
tags:
  - atlas/hallazgo
  - atlas/atasco-tecnico
---

# ATEC-002 — Migraciones SQL con prefijo `002` duplicado

## Evidencia en disco
- `supabase/migrations/002_rls_policies.sql`
- `supabase/migrations/002_seed_data.sql`

## Solución propuesta
1. Mover `002_seed_data.sql` a `supabase/seed.sql` (estándar Supabase CLI) o renumerar la secuencia para nuevos entornos sin alterar migraciones ya aplicadas en producción.

## Criterio de verificación
- Secuencia de migraciones sin colisiones de prefijo numérico.

## Resolución (2026-12-30)
- Movido `supabase/migrations/002_seed_data.sql` a `supabase/seed.sql` (convención estándar de Supabase CLI) y añadida `supabase/migrations/005_rls_hardening.sql`.
- Secuencia actual en `supabase/migrations/`: `001`, `002`, `003`, `004`, `005` sin colisiones.
