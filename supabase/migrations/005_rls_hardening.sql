-- ═══════════════════════════════════════════════════════════════
-- Limpieza RR — Hardening RLS & Privilegios de Columna (Migration 005)
-- Ejecutar en: Supabase Dashboard > SQL Editor (proyecto Limpieza RR)
-- Idempotente: seguro para re-ejecutar.
-- ═══════════════════════════════════════════════════════════════

-- ─── 1. Asegurar RLS habilitado en todas las tablas ──────────
ALTER TABLE IF EXISTS productos          ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS pedidos            ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS clientes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS cupones            ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS calificaciones     ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS proveedores        ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin_users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS whatsapp_config    ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS whatsapp_groups    ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS whatsapp_messages  ENABLE ROW LEVEL SECURITY;

-- ─── 2. PRODUCTOS: lectura pública SIN columna interna `costo` ─
DROP POLICY IF EXISTS "Productos públicos" ON productos;
DROP POLICY IF EXISTS "productos_public_read" ON productos;
CREATE POLICY "productos_public_read"
  ON productos FOR SELECT TO anon, authenticated
  USING (true);

REVOKE SELECT ON productos FROM anon, authenticated;
DO $$
DECLARE
  cols TEXT;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ')
  INTO cols
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'productos'
    AND column_name <> 'costo';

  IF cols IS NOT NULL THEN
    EXECUTE format('GRANT SELECT (%s) ON public.productos TO anon, authenticated', cols);
  END IF;
END $$;

-- ─── 3. PEDIDOS: solo service_role (sin INSERT/SELECT público) ─
DROP POLICY IF EXISTS "Clientes insertan pedidos" ON pedidos;
DROP POLICY IF EXISTS "pedidos_public_insert" ON pedidos;
DROP POLICY IF EXISTS "pedidos_anon_read" ON pedidos;
REVOKE ALL ON pedidos FROM anon, authenticated;

-- ─── 4. CUPONES: solo service_role (evitar enumeración pública) ─
DROP POLICY IF EXISTS "Cupones activos públicos" ON cupones;
DROP POLICY IF EXISTS "cupones_public_read_active" ON cupones;
REVOKE ALL ON cupones FROM anon, authenticated;

-- ─── 5. CALIFICACIONES: lectura pública SIN `telefono`, sin INSERT directo ─
DROP POLICY IF EXISTS "Clientes insertan reseñas" ON calificaciones;
DROP POLICY IF EXISTS "calificaciones_public_insert" ON calificaciones;
DROP POLICY IF EXISTS "Calificaciones públicas" ON calificaciones;
DROP POLICY IF EXISTS "calificaciones_public_read" ON calificaciones;

CREATE POLICY "calificaciones_public_read"
  ON calificaciones FOR SELECT TO anon, authenticated
  USING (aprobado = TRUE);

REVOKE INSERT, UPDATE, DELETE, SELECT ON calificaciones FROM anon, authenticated;
DO $$
DECLARE
  cols TEXT;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ')
  INTO cols
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'calificaciones'
    AND column_name <> 'telefono';

  IF cols IS NOT NULL THEN
    EXECUTE format('GRANT SELECT (%s) ON public.calificaciones TO anon, authenticated', cols);
  END IF;
END $$;

-- ─── 6. Tablas internas cerradas explícitamente a anon/authenticated ─
REVOKE ALL ON clientes           FROM anon, authenticated;
REVOKE ALL ON proveedores        FROM anon, authenticated;
REVOKE ALL ON admin_users        FROM anon, authenticated;
REVOKE ALL ON whatsapp_config    FROM anon, authenticated;
REVOKE ALL ON whatsapp_groups    FROM anon, authenticated;
REVOKE ALL ON whatsapp_templates FROM anon, authenticated;
REVOKE ALL ON whatsapp_messages  FROM anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- ROLLBACK (referencia manual en caso de emergencia):
-- GRANT SELECT ON public.productos TO anon, authenticated;
-- GRANT SELECT ON public.calificaciones TO anon, authenticated;
-- CREATE POLICY "cupones_public_read_active" ON cupones FOR SELECT TO anon USING (activo = true);
-- CREATE POLICY "pedidos_public_insert" ON pedidos FOR INSERT TO anon WITH CHECK (true);
-- CREATE POLICY "calificaciones_public_insert" ON calificaciones FOR INSERT TO anon WITH CHECK (true);
-- ═══════════════════════════════════════════════════════════════
