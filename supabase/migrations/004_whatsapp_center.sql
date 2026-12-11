-- ═══════════════════════════════════════════════════════════════
-- Limpieza RR — Centro WhatsApp Empresarial (Migration 004)
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ═══════════════════════════════════════════════════════════════

-- 1. Configuración Singleton de WhatsApp (Evolution API QR / Meta Business / Asistido)
CREATE TABLE IF NOT EXISTS whatsapp_config (
  id                   INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  provider             TEXT NOT NULL DEFAULT 'evolution' CHECK (provider IN ('evolution', 'meta_cloud', 'assisted')),
  evolution_url        TEXT NOT NULL DEFAULT '',
  evolution_api_key    TEXT NOT NULL DEFAULT '',
  evolution_instance   TEXT NOT NULL DEFAULT 'limpiezarr',
  meta_phone_number_id TEXT NOT NULL DEFAULT '',
  meta_access_token    TEXT NOT NULL DEFAULT '',
  meta_waba_id         TEXT NOT NULL DEFAULT '',
  meta_verify_token    TEXT NOT NULL DEFAULT '',
  webhook_secret       TEXT NOT NULL DEFAULT '',
  auto_notify_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO whatsapp_config (id, provider, evolution_instance, auto_notify_enabled)
VALUES (1, 'evolution', 'limpiezarr', FALSE)
ON CONFLICT (id) DO NOTHING;

-- 2. Grupos de WhatsApp de la Empresa
CREATE TABLE IF NOT EXISTS whatsapp_groups (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  jid         TEXT NOT NULL DEFAULT '',
  purpose     TEXT NOT NULL DEFAULT 'operacion',
  description TEXT NOT NULL DEFAULT '',
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO whatsapp_groups (name, slug, jid, purpose, description, active)
VALUES
  (
    'Domicilios y Bodega',
    'domicilios',
    '',
    'operacion',
    'Grupo interno para alistar pedidos nuevos y coordinar entregas.',
    TRUE
  ),
  (
    'Administración y Pagos',
    'pagos',
    '',
    'pagos',
    'Alertas de pagos confirmados y conciliación diaria.',
    TRUE
  ),
  (
    'Clientes y Conjuntos',
    'difusion',
    '',
    'difusion',
    'Grupo de clientes o conjuntos residenciales para catálogo y promociones.',
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. Plantillas de Mensajes Automáticos y Rápidos
CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id                BIGSERIAL PRIMARY KEY,
  slug              TEXT UNIQUE NOT NULL,
  name              TEXT NOT NULL,
  event_key         TEXT NOT NULL,
  target_type       TEXT NOT NULL CHECK (target_type IN ('client', 'group')),
  target_group_slug TEXT NOT NULL DEFAULT '',
  body              TEXT NOT NULL,
  auto_send         BOOLEAN NOT NULL DEFAULT FALSE,
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO whatsapp_templates (slug, name, event_key, target_type, target_group_slug, body, auto_send, active)
VALUES
  (
    'order_created_client',
    'Confirmación de pedido (Cliente)',
    'order_created_client',
    'client',
    '',
    E'¡Hola {nombre}! 👋 Gracias por tu compra en *{tienda}*.\n\nRecibimos tu pedido *#{pedido_id}*:\n{productos}\n\n💰 *Total:* {total}\n💳 *Medio de pago:* {pago}\n📍 *Entrega:* {direccion} ({barrio})\n\nTe avisaremos por aquí apenas confirmemos el despacho.',
    FALSE,
    TRUE
  ),
  (
    'order_created_group',
    'Alerta nuevo pedido (Domicilios)',
    'order_created_group',
    'group',
    'domicilios',
    E'🛎️ *NUEVO PEDIDO #{pedido_id}*\n👤 Cliente: {nombre}\n📍 Dirección: {direccion} — {barrio}\n🧴 Productos:\n{productos}\n💰 Total: {total} ({pago})',
    FALSE,
    TRUE
  ),
  (
    'payment_confirmed_client',
    'Pago confirmado (Cliente)',
    'payment_confirmed_client',
    'client',
    '',
    E'✅ ¡Hola {nombre}! Confirmamos el pago de tu pedido *#{pedido_id}* por *{total}* en *{tienda}*.\n\nYa pasamos tu orden a alistamiento para enviártela pronto.',
    FALSE,
    TRUE
  ),
  (
    'payment_confirmed_group',
    'Aviso pago validado (Pagos)',
    'payment_confirmed_group',
    'group',
    'pagos',
    E'💵 *PAGO VALIDADO #{pedido_id}*\n👤 Cliente: {nombre}\n💰 Monto: {total}\n💳 Método: {pago}',
    FALSE,
    TRUE
  ),
  (
    'order_preparing_client',
    'Pedido en preparación (Cliente)',
    'order_preparing_client',
    'client',
    '',
    E'🧴 ¡Hola {nombre}! Ya estamos preparando tus productos del pedido *#{pedido_id}* en *{tienda}*. Muy pronto saldrá a reparto.',
    FALSE,
    TRUE
  ),
  (
    'order_on_the_way_client',
    'Pedido en camino (Cliente)',
    'order_on_the_way_client',
    'client',
    '',
    E'🚚 ¡Buenas noticias, {nombre}! Tu pedido *#{pedido_id}* ya va *en camino* hacia {direccion} ({barrio}).\n\n💰 Valor: {total}. ¡Pendiente a tu celular!',
    FALSE,
    TRUE
  ),
  (
    'order_delivered_client',
    'Pedido entregado + reseña (Cliente)',
    'order_delivered_client',
    'client',
    '',
    E'✨ ¡Hola {nombre}! Tu pedido *#{pedido_id}* fue *entregado*.\n\nGracias por elegir *{tienda}*. Si te gustó la calidad de nuestros productos, déjanos tu calificación aquí:\n⭐ {link_resena}',
    FALSE,
    TRUE
  ),
  (
    'vip_promo_client',
    'Campaña Clientes VIP',
    'manual_campaign',
    'client',
    '',
    E'🌟 ¡Hola {nombre}! Por ser cliente especial de *{tienda}*, tienes envío GRATIS en pedidos desde $60.000 COP hoy.\n\nMira nuestro catálogo aquí: {link_tienda}',
    FALSE,
    TRUE
  ),
  (
    'group_catalog_promo',
    'Catálogo y promo semanal (Grupo)',
    'manual_group_campaign',
    'group',
    'difusion',
    E'🫧 *¡Renueva la limpieza de tu hogar con {tienda}!*\n\nFórmulas concentradas con aromas duraderos y *envío GRATIS en Bogotá desde $60.000 COP*.\n\nHaz tu pedido fácil aquí 👉 {link_tienda}',
    FALSE,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Historial / Bandeja de Mensajes WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id             BIGSERIAL PRIMARY KEY,
  direction      TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound')),
  target_type    TEXT NOT NULL CHECK (target_type IN ('client', 'group')),
  recipient_jid  TEXT NOT NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  message_text   TEXT NOT NULL,
  template_slug  TEXT NOT NULL DEFAULT '',
  provider       TEXT NOT NULL DEFAULT 'evolution',
  status         TEXT NOT NULL DEFAULT 'sent',
  external_id    TEXT NOT NULL DEFAULT '',
  error_message  TEXT NOT NULL DEFAULT '',
  order_id       BIGINT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_messages_created_idx
  ON whatsapp_messages(created_at DESC);

CREATE INDEX IF NOT EXISTS whatsapp_messages_recipient_idx
  ON whatsapp_messages(recipient_jid, created_at DESC);

-- 5. Row Level Security (solo service_role via API protegida)
ALTER TABLE whatsapp_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_messages ENABLE ROW LEVEL SECURITY;

-- 6. Esquema separado para Evolution API (si se reutiliza este mismo Supabase en Render)
CREATE SCHEMA IF NOT EXISTS evolution;
