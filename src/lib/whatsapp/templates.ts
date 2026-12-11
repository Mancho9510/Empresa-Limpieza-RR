import { BRAND_NAME, SITE_URL } from '@/lib/config/brand'
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/orders'
import { fmtCOP } from '@/lib/utils/format'
import type { WhatsAppGroupRow, WhatsAppTemplateRow } from './types'

export const TEMPLATE_VARIABLES = [
  { key: 'nombre', label: 'Nombre cliente', sample: 'Laura Gómez' },
  { key: 'pedido_id', label: 'N° Pedido', sample: '00124' },
  { key: 'total', label: 'Total COP', sample: '$68.000' },
  { key: 'productos', label: 'Lista productos', sample: '• 2× Desinfectante Lavanda\n• 1× Jabón Líquido' },
  { key: 'direccion', label: 'Dirección', sample: 'Cra 15 #82-30 Apto 402' },
  { key: 'barrio', label: 'Barrio', sample: 'Chapinero' },
  { key: 'pago', label: 'Método de pago', sample: 'Nequi' },
  { key: 'estado', label: 'Estado envío', sample: 'En camino' },
  { key: 'link_resena', label: 'Link reseña', sample: `${SITE_URL}/#resenas` },
  { key: 'link_tienda', label: 'Link tienda', sample: SITE_URL },
  { key: 'tienda', label: 'Marca', sample: BRAND_NAME },
] as const

export const WHATSAPP_EVENT_OPTIONS = [
  {
    value: 'order_created_client',
    label: 'Nuevo pedido → Cliente',
    targetType: 'client' as const,
  },
  {
    value: 'order_created_group',
    label: 'Nuevo pedido → Grupo',
    targetType: 'group' as const,
  },
  {
    value: 'payment_confirmed_client',
    label: 'Pago validado → Cliente',
    targetType: 'client' as const,
  },
  {
    value: 'payment_confirmed_group',
    label: 'Pago validado → Grupo',
    targetType: 'group' as const,
  },
  {
    value: 'order_preparing_client',
    label: 'Pedido en preparación → Cliente',
    targetType: 'client' as const,
  },
  {
    value: 'order_on_the_way_client',
    label: 'Pedido en camino → Cliente',
    targetType: 'client' as const,
  },
  {
    value: 'order_delivered_client',
    label: 'Pedido entregado → Cliente',
    targetType: 'client' as const,
  },
  {
    value: 'manual_campaign',
    label: 'Campaña / Manual → Cliente',
    targetType: 'client' as const,
  },
  {
    value: 'manual_group_campaign',
    label: 'Difusión / Manual → Grupo',
    targetType: 'group' as const,
  },
] as const

export const DEFAULT_WHATSAPP_GROUPS: WhatsAppGroupRow[] = [
  {
    id: 1,
    name: 'Domicilios y Bodega',
    slug: 'domicilios',
    jid: '',
    purpose: 'operacion',
    description: 'Grupo interno para alistar pedidos nuevos y coordinar entregas.',
    active: true,
  },
  {
    id: 2,
    name: 'Administración y Pagos',
    slug: 'pagos',
    jid: '',
    purpose: 'pagos',
    description: 'Alertas de pagos confirmados y conciliación diaria.',
    active: true,
  },
  {
    id: 3,
    name: 'Clientes y Conjuntos',
    slug: 'difusion',
    jid: '',
    purpose: 'difusion',
    description: 'Grupo de clientes o conjuntos residenciales para catálogo y promociones.',
    active: true,
  },
]

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplateRow[] = [
  {
    id: 1,
    slug: 'order_created_client',
    name: 'Confirmación de pedido (Cliente)',
    event_key: 'order_created_client',
    target_type: 'client',
    target_group_slug: '',
    body: `¡Hola {nombre}! 👋 Gracias por tu compra en *{tienda}*.\n\nRecibimos tu pedido *#{pedido_id}*:\n{productos}\n\n💰 *Total:* {total}\n💳 *Medio de pago:* {pago}\n📍 *Entrega:* {direccion} ({barrio})\n\nTe avisaremos por aquí apenas confirmemos el despacho.`,
    auto_send: false,
    active: true,
  },
  {
    id: 2,
    slug: 'order_created_group',
    name: 'Alerta nuevo pedido (Domicilios)',
    event_key: 'order_created_group',
    target_type: 'group',
    target_group_slug: 'domicilios',
    body: `🛎️ *NUEVO PEDIDO #{pedido_id}*\n👤 Cliente: {nombre}\n📍 Dirección: {direccion} — {barrio}\n🧴 Productos:\n{productos}\n💰 Total: {total} ({pago})`,
    auto_send: false,
    active: true,
  },
  {
    id: 3,
    slug: 'payment_confirmed_client',
    name: 'Pago confirmado (Cliente)',
    event_key: 'payment_confirmed_client',
    target_type: 'client',
    target_group_slug: '',
    body: `✅ ¡Hola {nombre}! Confirmamos el pago de tu pedido *#{pedido_id}* por *{total}* en *{tienda}*.\n\nYa pasamos tu orden a alistamiento para enviártela pronto.`,
    auto_send: false,
    active: true,
  },
  {
    id: 4,
    slug: 'payment_confirmed_group',
    name: 'Aviso pago validado (Pagos)',
    event_key: 'payment_confirmed_group',
    target_type: 'group',
    target_group_slug: 'pagos',
    body: `💵 *PAGO VALIDADO #{pedido_id}*\n👤 Cliente: {nombre}\n💰 Monto: {total}\n💳 Método: {pago}`,
    auto_send: false,
    active: true,
  },
  {
    id: 5,
    slug: 'order_preparing_client',
    name: 'Pedido en preparación (Cliente)',
    event_key: 'order_preparing_client',
    target_type: 'client',
    target_group_slug: '',
    body: `🧴 ¡Hola {nombre}! Ya estamos preparando tus productos del pedido *#{pedido_id}* en *{tienda}*. Muy pronto saldrá a reparto.`,
    auto_send: false,
    active: true,
  },
  {
    id: 6,
    slug: 'order_on_the_way_client',
    name: 'Pedido en camino (Cliente)',
    event_key: 'order_on_the_way_client',
    target_type: 'client',
    target_group_slug: '',
    body: `🚚 ¡Buenas noticias, {nombre}! Tu pedido *#{pedido_id}* ya va *en camino* hacia {direccion} ({barrio}).\n\n💰 Valor: {total}. ¡Pendiente a tu celular!`,
    auto_send: false,
    active: true,
  },
  {
    id: 7,
    slug: 'order_delivered_client',
    name: 'Pedido entregado + reseña (Cliente)',
    event_key: 'order_delivered_client',
    target_type: 'client',
    target_group_slug: '',
    body: `✨ ¡Hola {nombre}! Tu pedido *#{pedido_id}* fue *entregado*.\n\nGracias por elegir *{tienda}*. Si te gustó la calidad de nuestros productos, déjanos tu calificación aquí:\n⭐ {link_resena}`,
    auto_send: false,
    active: true,
  },
  {
    id: 8,
    slug: 'vip_promo_client',
    name: 'Campaña Clientes VIP',
    event_key: 'manual_campaign',
    target_type: 'client',
    target_group_slug: '',
    body: `🌟 ¡Hola {nombre}! Por ser cliente especial de *{tienda}*, tienes envío GRATIS en pedidos desde $60.000 COP hoy.\n\nMira nuestro catálogo aquí: {link_tienda}`,
    auto_send: false,
    active: true,
  },
  {
    id: 9,
    slug: 'group_catalog_promo',
    name: 'Catálogo y promo semanal (Grupo)',
    event_key: 'manual_group_campaign',
    target_type: 'group',
    target_group_slug: 'difusion',
    body: `🫧 *¡Renueva la limpieza de tu hogar con {tienda}!*\n\nFórmulas concentradas con aromas duraderos y *envío GRATIS en Bogotá desde $60.000 COP*.\n\nHaz tu pedido fácil aquí 👉 {link_tienda}`,
    auto_send: false,
    active: true,
  },
]

export function renderWhatsAppTemplate(
  body: string,
  vars: Record<string, string | number | null | undefined>
): string {
  return String(body || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const val = vars[key]
    if (val === undefined || val === null) return match
    return String(val)
  })
}

export function buildOrderTemplateVars(pedido: {
  id?: number | string
  nombre?: string
  total?: number
  direccion?: string
  casa?: string
  barrio?: string
  pago?: string
  estado_envio?: string
  productos?: string
  productos_json?: Array<{ nombre: string; qty: number; tamano?: string }>
}): Record<string, string> {
  const num = pedido.id ? String(pedido.id).padStart(5, '0') : '00000'
  const itemsText =
    pedido.productos_json && pedido.productos_json.length > 0
      ? pedido.productos_json
          .map((item) => `• ${item.qty}× ${item.nombre}${item.tamano ? ` (${item.tamano})` : ''}`)
          .join('\n')
      : pedido.productos || 'Productos Limpieza RR'

  const dirFull = [pedido.direccion, pedido.casa].filter(Boolean).join(' ')

  return {
    nombre: pedido.nombre || 'Cliente',
    pedido_id: num,
    total: fmtCOP(pedido.total || 0),
    productos: itemsText,
    direccion: dirFull || 'Por confirmar',
    barrio: pedido.barrio || 'Bogotá',
    pago: PAYMENT_METHOD_LABELS[pedido.pago || ''] || pedido.pago || 'Por definir',
    estado: pedido.estado_envio || 'Recibido',
    link_resena: `${SITE_URL}/#resenas`,
    link_tienda: SITE_URL,
    tienda: BRAND_NAME,
  }
}
