-- ═══════════════════════════════════════════════════════════════
-- Limpieza RR — Security, Schema & Stock RPC Fixes (Migration 003)
-- Ejecutar en: Supabase Dashboard > SQL Editor (proyecto Limpieza RR)
-- Alineado con el esquema real en producción (productos.id BIGINT)
-- ═══════════════════════════════════════════════════════════════

-- 1. Eliminar política insegura que exponía todos los pedidos a anon
DROP POLICY IF EXISTS "pedidos_anon_read" ON pedidos;

-- 2. Asegurar columna aprobado en calificaciones y restringir lectura pública
ALTER TABLE calificaciones
  ADD COLUMN IF NOT EXISTS aprobado BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS calificaciones_aprobado_idx
  ON calificaciones(aprobado, estrellas);

DROP POLICY IF EXISTS "public_read_calificaciones" ON calificaciones;
DROP POLICY IF EXISTS "calificaciones_public_read" ON calificaciones;
DROP POLICY IF EXISTS "Calificaciones públicas" ON calificaciones;
CREATE POLICY "calificaciones_public_read"
  ON calificaciones FOR SELECT TO anon, authenticated
  USING (aprobado = TRUE);

-- 3. Reemplazar funciones de stock usando BIGINT (productos.id es BIGINT en producción)
DROP FUNCTION IF EXISTS decrement_stock(UUID, INTEGER);
DROP FUNCTION IF EXISTS increment_stock(UUID, INTEGER);

CREATE OR REPLACE FUNCTION decrement_stock(product_id BIGINT, qty INTEGER)
RETURNS VOID
SET search_path = public
AS $$
BEGIN
  UPDATE productos
  SET stock = GREATEST(COALESCE(stock, 0) - GREATEST(qty, 0), 0)
  WHERE id = product_id AND stock IS NOT NULL AND stock > 0;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION increment_stock(product_id BIGINT, qty INTEGER)
RETURNS VOID
SET search_path = public
AS $$
BEGIN
  UPDATE productos
  SET stock = COALESCE(stock, 0) + GREATEST(qty, 0)
  WHERE id = product_id AND stock IS NOT NULL;
END;
$$ LANGUAGE plpgsql;

-- 4. Función increment_coupon_usage para contabilizar usos reales de cupones
CREATE OR REPLACE FUNCTION increment_coupon_usage(coupon_code TEXT)
RETURNS VOID
SET search_path = public
AS $$
BEGIN
  UPDATE cupones
  SET usos_actuales = COALESCE(usos_actuales, 0) + 1
  WHERE codigo = UPPER(TRIM(coupon_code));
END;
$$ LANGUAGE plpgsql;

-- 5. Índices de rendimiento en consultas frecuentes
CREATE INDEX IF NOT EXISTS pedidos_estado_pago_idx ON pedidos(estado_pago);
CREATE INDEX IF NOT EXISTS pedidos_estado_envio_idx ON pedidos(estado_envio);
CREATE INDEX IF NOT EXISTS productos_categoria_idx ON productos(categoria);
