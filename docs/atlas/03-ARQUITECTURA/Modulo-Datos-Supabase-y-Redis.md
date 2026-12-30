---
titulo: "Módulo Datos, Supabase y Redis"
tipo_nota: modulo
capa: datos
riesgo: medio
estado: activo
archivos_clave:
  - "src/lib/supabase/admin.ts"
  - "src/lib/supabase/client.ts"
  - "src/lib/supabase/server.ts"
  - "src/lib/redis.ts"
  - "src/lib/ratelimit.ts"
  - "supabase/migrations/001_initial_schema.sql"
  - "supabase/migrations/004_whatsapp_center.sql"
  - "supabase/migrations/005_rls_hardening.sql"
lineas_aprox: 1200
actualizado: 2026-12-30
tags:
  - atlas/modulo
---

# Módulo Datos, Supabase y Redis

## Responsabilidad
Gestiona la persistencia en PostgreSQL (Supabase con clientes SSR/admin/client), migraciones SQL, políticas RLS y rate limiting distribuido mediante Upstash Redis.

## Migraciones SQL (`supabase/migrations/`)
1. `001_initial_schema.sql`
2. `002_rls_policies.sql`
3. `003_security_and_stock_fixes.sql`
4. `004_whatsapp_center.sql`
5. `005_rls_hardening.sql` *(ejecutada en Supabase el 2026-12-30)*

*(Seed separado en `supabase/seed.sql`. También existe `scripts/supabase_schema.sql` y utilidades de migración `scripts/migrate*.mjs`.)*

## Hallazgos asociados
- [[ERR-001-RateLimit-Proxy-FailOpen-Sin-Alerta]]
- [[ATEC-002-Migraciones-Numeracion-Duplicada-002]]
