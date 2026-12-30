/**
 * API Client — Limpieza RR
 * Funciones typed para hacer fetch desde Client Components al API.
 */

const BASE = '/api'

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error de red' }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }
  return res.json()
}

// ─── Admin Summary ──────────────────────────────────────────
export function fetchAdminSummary() {
  return apiFetch<{ ok: boolean; data: AdminSummaryAPI }>('/admin/summary')
}

// ─── Productos ──────────────────────────────────────────────
export function fetchProductos() {
  return apiFetch<{ ok: boolean; data: ProductoAPI[] }>('/productos')
}

export function postProductoAccion(accion: string, data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data?: ProductoAPI }>('/productos', {
    method: 'POST',
    body: JSON.stringify({ accion, ...data }),
  })
}

export async function uploadImagenProducto(file: File, slot: string = '1') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('slot', slot)
  const res = await fetch('/api/productos', {
    method: 'PUT',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Error al subir imagen')
  }
  return res.json() as Promise<{ ok: boolean; url: string; fileName: string }>
}

// ─── Pedidos ────────────────────────────────────────────────
export function postPedido(pedido: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; id?: number; error?: string }>('/pedidos', {
    method: 'POST',
    body: JSON.stringify(pedido),
  })
}

export function postPedidoManual(pedido: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; id?: number; pedido?: PedidoAPI; error?: string }>('/pedidos', {
    method: 'POST',
    body: JSON.stringify({ accion: 'crear_manual', ...pedido }),
  })
}

export function postAccionPedido(accion: string, data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean }>('/pedidos', {
    method: 'POST',
    body: JSON.stringify({ accion, ...data }),
  })
}

export function fetchPedidos(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return apiFetch<{ ok: boolean; data: PedidoAPI[] }>(`/pedidos${qs}`)
}

// ─── Historial / Estado ─────────────────────────────────────
export function fetchHistorial(telefono: string) {
  return apiFetch<{ ok: boolean; data: PedidoAPI[] }>(`/historial?telefono=${telefono}`)
}

export function fetchEstado(telefono: string) {
  return apiFetch<{ ok: boolean; data: PedidoAPI | null }>(`/estado?telefono=${telefono}`)
}

// ─── Cupones ────────────────────────────────────────────────
export function validarCupon(code: string) {
  return apiFetch<{
    ok: boolean
    error?: string
    cupon?: { code: string; type: 'pct' | 'fixed'; value: number; label: string }
  }>(`/cupones?code=${encodeURIComponent(code)}`)
}

export function fetchCupones() {
  return apiFetch<{ ok: boolean; data: CuponAPI[] }>('/cupones')
}

export function postCupon(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: CuponAPI }>('/cupones', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function patchCupon(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: CuponAPI }>('/cupones', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function deleteCupon(id: number) {
  return apiFetch<{ ok: boolean }>(`/cupones?id=${id}`, {
    method: 'DELETE',
  })
}

// ─── Reseñas ────────────────────────────────────────────────
export function fetchResenas() {
  return apiFetch<{
    ok: boolean
    data: CalificacionAPI[]
    stats: { total: number; avg: number }
  }>('/resenas')
}

export function fetchResenasAdmin() {
  return apiFetch<{
    ok: boolean
    data: CalificacionAPI[]
    stats: { total: number; aprobadas: number; ocultas: number; avg: number }
  }>('/resenas?admin=true')
}

export function postResena(data: { telefono?: string; estrellas: number; comentario?: string }) {
  return apiFetch<{ ok: boolean }>('/resenas', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function patchResena(id: number, aprobado: boolean) {
  return apiFetch<{ ok: boolean; data: CalificacionAPI }>('/resenas', {
    method: 'PATCH',
    body: JSON.stringify({ id, aprobado }),
  })
}

export function deleteResena(id: number) {
  return apiFetch<{ ok: boolean }>(`/resenas?id=${id}`, {
    method: 'DELETE',
  })
}

// ─── Clientes ────────────────────────────────────────────────
export function fetchClientes(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return apiFetch<{ ok: boolean; data: ClienteAPI[] }>(`/clientes${qs}`)
}

export function fetchClienteDetalle(telefono: string) {
  return apiFetch<{ ok: boolean; data: ClienteAPI | null; pedidos: PedidoAPI[] }>(
    `/clientes?with_orders=true&telefono=${encodeURIComponent(telefono)}`
  )
}

export function patchCliente(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: ClienteAPI }>('/clientes', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// ─── Proveedores ──────────────────────────────────────────────
export function fetchProveedores(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return apiFetch<{ ok: boolean; data: ProveedorAPI[] }>(`/proveedores${qs}`)
}

export function postProveedor(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean }>('/proveedores', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ─── Dashboard ──────────────────────────────────────────────
export function fetchDashboard() {
  return apiFetch<{ ok: boolean; data: DashboardAPI }>('/dashboard')
}

// ─── Rentabilidad ───────────────────────────────────────────
export function fetchRentabilidad(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return apiFetch<{ ok: boolean; data: RentabilidadAPI }>(`/rentabilidad${qs}`)
}

// ─── Admin Usuarios ─────────────────────────────────────────
export function fetchAdminUsuarios() {
  return apiFetch<{ ok: boolean; data: AdminUserAPI[] }>('/admin/usuarios')
}

export function postAdminUsuario(data: { email: string; password: string; role: string }) {
  return apiFetch<{ ok: boolean; data: AdminUserAPI }>('/admin/usuarios', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function patchAdminUsuario(data: { id: string; role?: string; password?: string }) {
  return apiFetch<{ ok: boolean; data: AdminUserAPI }>('/admin/usuarios', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function deleteAdminUsuario(id: string) {
  return apiFetch<{ ok: boolean }>(`/admin/usuarios?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// ─── Auth ───────────────────────────────────────────────────
export function postLogin(email: string, password: string) {
  return apiFetch<{ ok: boolean; error?: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function postLogout() {
  return apiFetch<{ ok: boolean }>('/auth/logout', { method: 'POST' })
}

// ─── WhatsApp Empresarial ──────────────────────────────────
import type {
  WhatsAppConfigPublic,
  WhatsAppConnectionStatus,
  WhatsAppGroupRow,
  WhatsAppTemplateRow,
  WhatsAppMessageRow,
  RemoteWhatsAppGroup,
} from '@/lib/whatsapp/types'

export function fetchWhatsAppConfig() {
  return apiFetch<{ ok: boolean; data: WhatsAppConfigPublic; tableMissing?: boolean }>(
    '/whatsapp/config'
  )
}

export function patchWhatsAppConfig(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: WhatsAppConfigPublic }>('/whatsapp/config', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function fetchWhatsAppConnection() {
  return apiFetch<{
    ok: boolean
    provider: string
    status: WhatsAppConnectionStatus
    detail: string
    tableMissing?: boolean
  }>('/whatsapp/connection')
}

export function postWhatsAppConnectionAction(
  action: 'connect' | 'reset' | 'disconnect' | 'sync_groups',
  payload?: { phoneNumber?: string }
) {
  return apiFetch<{
    ok: boolean
    qrBase64?: string
    pairingCode?: string
    status?: WhatsAppConnectionStatus
    message?: string
    groups?: RemoteWhatsAppGroup[]
  }>('/whatsapp/connection', {
    method: 'POST',
    body: JSON.stringify({ action, ...(payload || {}) }),
  })
}

export function fetchWhatsAppGroups() {
  return apiFetch<{ ok: boolean; data: WhatsAppGroupRow[]; tableMissing?: boolean }>(
    '/whatsapp/groups'
  )
}

export function postWhatsAppGroup(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: WhatsAppGroupRow }>('/whatsapp/groups', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function patchWhatsAppGroup(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: WhatsAppGroupRow }>('/whatsapp/groups', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function deleteWhatsAppGroup(id: number) {
  return apiFetch<{ ok: boolean }>(`/whatsapp/groups?id=${id}`, {
    method: 'DELETE',
  })
}

export function fetchWhatsAppTemplates() {
  return apiFetch<{ ok: boolean; data: WhatsAppTemplateRow[]; tableMissing?: boolean }>(
    '/whatsapp/templates'
  )
}

export function postWhatsAppTemplate(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: WhatsAppTemplateRow }>('/whatsapp/templates', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function patchWhatsAppTemplate(data: Record<string, unknown>) {
  return apiFetch<{ ok: boolean; data: WhatsAppTemplateRow }>('/whatsapp/templates', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function deleteWhatsAppTemplate(id: number) {
  return apiFetch<{ ok: boolean }>(`/whatsapp/templates?id=${id}`, {
    method: 'DELETE',
  })
}

export function fetchWhatsAppMessages(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return apiFetch<{ ok: boolean; data: WhatsAppMessageRow[]; tableMissing?: boolean }>(
    `/whatsapp/messages${qs}`
  )
}

export function postWhatsAppSend(data: Record<string, unknown>) {
  return apiFetch<{
    ok: boolean
    mode?: string
    waUrl?: string | null
    batch?: boolean
    sent?: number
    failed?: number
    error?: string
  }>('/whatsapp/send', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ─── Types ──────────────────────────────────────────────────
export interface AdminSummaryAPI {
  role: string
  userId: string
  counts: {
    pedidosPorValidarPago: number
    pedidosPorDespachar: number
    stockCritico: number
    resenasOcultas: number
    cuponesActivos: number
  }
  pendingPayments: Array<{
    id: number
    fecha: string
    nombre: string
    telefono: string
    pago: string
    total: number
    estado_pago: string
    estado_envio: string
    barrio: string
    productos_json?: Array<{ id: string; nombre: string; qty: number; precio: number }>
  }>
}

export interface ProductoAPI {
  id: string
  nombre: string
  tamano: string
  precio: number
  costo: number
  categoria: string
  destacado: boolean
  emoji: string
  descripcion: string
  imagen: string
  imagen2: string
  imagen3: string
  stock: number | null
  created_at?: string
  updated_at?: string
}

export interface PedidoAPI {
  id: number
  fecha: string
  nombre: string
  telefono: string
  ciudad: string
  departamento: string
  barrio: string
  direccion: string
  casa: string
  conjunto: string
  nota: string
  cupon: string
  descuento: number
  pago: string
  zona_envio: string
  costo_envio: number
  subtotal: number
  total: number
  estado_pago: string
  estado_envio: string
  productos: string
  productos_json: Array<{ id: string; nombre: string; tamano?: string; precio: number; qty: number; emoji?: string }>
  archivado: boolean
}

export interface CalificacionAPI {
  id: number
  telefono?: string
  estrellas: number
  comentario: string
  fecha?: string
  created_at?: string
  aprobado?: boolean
}

export interface CuponAPI {
  id: number
  codigo: string
  descripcion: string
  tipo: 'PORCENTAJE' | 'VALOR_FIJO'
  valor: number
  usos_maximos: number | null
  usos_actuales: number
  vencimiento: string | null
  activo: boolean
  created_at?: string
}

export interface AdminUserAPI {
  id: string
  email: string
  role: 'admin' | 'superadmin' | string
}

export interface DashboardAPI {
  hoy: { pedidos: number; total: number }
  mes: { pedidos: number; total: number; ingresosNetos: number; gananciaNetaMes: number; descuentos: number; costoEnvio: number }
  mesAnterior: { pedidos: number; total: number }
  crecimientoMes: number
  general: {
    totalPedidos: number
    totalGeneral: number
    pendientes: number
    totalPendienteValor: number
    ticketPromedio: number
    tasaCancelacion: number
    pedidosConCupon: number
    pedidosSinCupon: number
  }
  estados: Record<string, number>
  ventasPorDia: Array<{ fecha: string; total: number; pedidos: number }>
  ventasPorHora: Array<{ hora: number; pedidos: number }>
  topProductos: Array<{ nombre: string; qty: number; total: number; categoria: string }>
  topProductosPorIngresos: Array<{ nombre: string; qty: number; total: number; categoria: string }>
  ventasPorCategoria: Array<{ categoria: string; total: number; qty: number }>
  stockBajo: Array<{ id: string; nombre: string; stock: number; categoria: string }>
  clientes: {
    total: number
    vip: number
    recurrentes: number
    nuevos: number
    lvtPromedio: number
    tasaRecurrencia: number
    top: Array<{ nombre: string; telefono: string; totalPedidos: number; totalGastado: number; tipo: string }>
    porMes: Array<{ mes: string; nuevos: number }>
  }
  rating: {
    total: number
    avg: number
    distribucion: Array<{ estrellas: number; count: number }>
    recientes: Array<{ estrellas: number; comentario: string; fecha: string; telefono: string }>
  }
}

export interface ClienteAPI {
  id: number
  nombre: string
  telefono: string
  ciudad: string
  barrio: string
  direccion: string
  primera_compra: string
  ultima_compra: string
  total_pedidos: number
  total_gastado: number
  tipo: string
  notas?: string
  created_at: string
}

export interface RentabilidadAPI {
  totalPedidos: number
  totalIngresos: number
  totalCostos: number
  gananciaNeta: number
  margenGeneral: number
  productosVendidos: Array<{
    id: string
    nombre: string
    tamano: string
    qty: number
    ingresoBruto: number
    costoOp: number
    gananciaNeta: number
    margen: number
  }>
}

export interface ProveedorAPI {
  id: number
  nombre: string
  contacto: string
  telefono: string
  email: string
  estado: string
  notas: string
  created_at: string
}
