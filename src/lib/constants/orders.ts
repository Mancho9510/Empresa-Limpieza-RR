/**
 * Centralized Order, Shipping, Payment & Client Tier Constants — Limpieza RR (SSOT)
 */

export const SHIPPING_STATUSES = [
  'Recibido',
  'En preparación',
  'En camino',
  'Entregado',
  'Cancelado',
] as const

export type ShippingStatus = (typeof SHIPPING_STATUSES)[number]

export const SHIPPING_FLOW_STEPS: ReadonlyArray<{
  key: Exclude<ShippingStatus, 'Cancelado'>
  label: string
  color: string
  badgeVariant: 'info' | 'warning' | 'primary' | 'success'
}> = [
  { key: 'Recibido', label: 'Recibido', color: '#3B82F6', badgeVariant: 'info' },
  { key: 'En preparación', label: 'Preparando', color: '#F59E0B', badgeVariant: 'warning' },
  { key: 'En camino', label: 'En camino', color: '#14B8A6', badgeVariant: 'primary' },
  { key: 'Entregado', label: 'Entregado', color: '#0D9488', badgeVariant: 'success' },
]

export const PAYMENT_STATUSES = ['PENDIENTE', 'PAGADO', 'CANCELADO'] as const

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const PAYMENT_METHODS = [
  { value: 'TRANSFERENCIA', label: 'Transferencia Bancaria', shortLabel: 'Transferencia' },
  { value: 'NEQUI', label: 'Nequi', shortLabel: 'Nequi' },
  { value: 'BREB', label: 'Bre-B', shortLabel: 'Bre-B' },
  { value: 'DAVIPLATA', label: 'Daviplata', shortLabel: 'Daviplata' },
  { value: 'CONTRA_ENTREGA', label: 'Contra entrega', shortLabel: 'Contra entrega' },
] as const

export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number]['value']

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  TRANSFERENCIA: 'Transferencia Bancaria',
  NEQUI: 'Nequi',
  BREB: 'Bre-B',
  DAVIPLATA: 'Daviplata',
  CONTRA_ENTREGA: 'Contra entrega',
  NEQUI_DAVIPLATA: 'Nequi / Daviplata',
}

export const SHIPPING_ZONES_BOGOTA = [
  'Zona 1 — Centro (Candelaria, Santa Fe)',
  'Zona 2 — Norte (Usaquén, Chapinero)',
  'Zona 3 — Sur (Kennedy, Bosa, Ciudad Bolívar)',
  'Zona 4 — Occidente (Engativá, Fontibón)',
  'Zona 5 — Noroccidente (Suba, Barrios Unidos)',
] as const

export const CLIENT_TIERS = ['Nuevo', 'Recurrente', 'VIP'] as const

export type ClientTier = (typeof CLIENT_TIERS)[number]

/**
 * Classifies a customer consistently across checkout and CRM views.
 */
export function classifyClient(totalPedidos: number, totalGastado: number): ClientTier {
  if (totalPedidos >= 5 || totalGastado >= 500000) return 'VIP'
  if (totalPedidos >= 2 || totalGastado >= 150000) return 'Recurrente'
  return 'Nuevo'
}
