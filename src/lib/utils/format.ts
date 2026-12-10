/**
 * Shared Formatting & Sanitization Utilities — Limpieza RR (SSOT)
 */

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/**
 * Formats a numeric value as Colombian Pesos (COP).
 */
export function fmtCOP(n: number | null | undefined): string {
  const num = Number(n)
  return copFormatter.format(Number.isFinite(num) ? num : 0)
}

/**
 * Formats an ISO timestamp in Colombian locale.
 */
export function fmtDateCO(
  iso: string | null | undefined,
  options?: { withTime?: boolean; weekday?: boolean }
): string {
  if (!iso) return 'N/A'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'N/A'

  return date.toLocaleDateString('es-CO', {
    timeZone: 'America/Bogota',
    ...(options?.weekday ? { weekday: 'long' } : {}),
    day: 'numeric',
    month: 'short',
    year: options?.withTime ? undefined : 'numeric',
    ...(options?.withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

/**
 * Escapes HTML special characters to prevent injection inside email templates.
 */
export function escapeHtml(value: unknown): string {
  const str = String(value ?? '')
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Strips PostgREST filter control characters before interpolating into `.or(...)`.
 */
export function sanitizePostgrestSearch(raw: string): string {
  return String(raw || '')
    .replace(/[,()*%\\]/g, ' ')
    .trim()
    .slice(0, 100)
}
