'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  LayoutDashboard,
  Package,
  Boxes,
  Users,
  TrendingUp,
  Tag,
  Star,
  Factory,
  ShieldCheck,
  Plus,
  Clock,
  AlertTriangle,
  ExternalLink,
  X,
  ArrowRight,
  MessageCircle,
} from 'lucide-react'
import {
  fetchPedidos,
  fetchClientes,
  fetchProductos,
  type PedidoAPI,
  type ClienteAPI,
  type ProductoAPI,
} from '@/lib/store/api-client'
import { fmtCOP } from '@/lib/utils/format'
import styles from './AdminCommandPalette.module.css'

interface AdminCommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  role?: string
}

export default function AdminCommandPalette({
  isOpen,
  onClose,
  role,
}: AdminCommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [pedidosRes, setPedidosRes] = useState<PedidoAPI[]>([])
  const [clientesRes, setClientesRes] = useState<ClienteAPI[]>([])
  const [productosRes, setProductosRes] = useState<ProductoAPI[]>([])
  const productosCacheRef = useRef<ProductoAPI[] | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const isSuperAdmin = role === 'superadmin'

  useEffect(() => {
    if (!isOpen) return
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 30)
    return () => clearTimeout(timer)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) return
    const q = query.trim()
    if (q.length < 2) return

    let cancelled = false
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const [pedRes, cliRes, prodList] = await Promise.all([
          fetchPedidos({ q, archivado: 'false' }).catch(() => ({ ok: false, data: [] as PedidoAPI[] })),
          fetchClientes({ q }).catch(() => ({ ok: false, data: [] as ClienteAPI[] })),
          productosCacheRef.current
            ? Promise.resolve(productosCacheRef.current)
            : fetchProductos()
                .then((r) => {
                  const list = r.ok ? r.data : []
                  productosCacheRef.current = list
                  return list
                })
                .catch(() => [] as ProductoAPI[]),
        ])

        if (cancelled) return
        setPedidosRes((pedRes.ok ? pedRes.data : []).slice(0, 4))
        setClientesRes((cliRes.ok ? cliRes.data : []).slice(0, 4))
        const lower = q.toLowerCase()
        setProductosRes(
          prodList
            .filter(
              (p) =>
                p.nombre.toLowerCase().includes(lower) ||
                (p.categoria || '').toLowerCase().includes(lower)
            )
            .slice(0, 4)
        )
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 240)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [isOpen, query])

  if (!isOpen) return null

  const go = (href: string) => {
    setQuery('')
    setPedidosRes([])
    setClientesRes([])
    setProductosRes([])
    onClose()
    router.push(href)
  }

  const qLower = query.trim().toLowerCase()

  const quickActions = [
    {
      label: 'Nuevo Pedido Instantáneo (POS)',
      sub: 'Crear venta rápida desde el panel',
      icon: Plus,
      href: '/admin/pedidos?pos=1',
    },
    {
      label: 'Validar Pagos Pendientes',
      sub: 'Filtrar pedidos por confirmar pago',
      icon: Clock,
      href: '/admin/pedidos?pago=PENDIENTE',
    },
    {
      label: 'Revisar Stock Crítico',
      sub: 'Productos con 5 o menos unidades',
      icon: AlertTriangle,
      href: '/admin/inventario?filter=low',
    },
    {
      label: 'Abrir Centro WhatsApp',
      sub: 'Mensajería a clientes, grupos, plantillas y QR',
      icon: MessageCircle,
      href: '/admin/whatsapp',
    },
    {
      label: 'Ir a la Tienda Pública',
      sub: 'Abrir catálogo en la tienda',
      icon: ExternalLink,
      href: '/',
    },
  ].filter(
    (a) =>
      !qLower ||
      a.label.toLowerCase().includes(qLower) ||
      a.sub.toLowerCase().includes(qLower)
  )

  const modules = [
    { label: 'Dashboard Analítico', icon: LayoutDashboard, href: '/admin/dashboard' },
    { label: 'Gestión de Pedidos', icon: Package, href: '/admin/pedidos' },
    { label: 'Inventario y Catálogo', icon: Boxes, href: '/admin/inventario' },
    { label: 'Directorio de Clientes', icon: Users, href: '/admin/clientes' },
    { label: 'Centro WhatsApp', icon: MessageCircle, href: '/admin/whatsapp' },
    { label: 'Rentabilidad y Márgenes', icon: TrendingUp, href: '/admin/rentabilidad' },
    { label: 'Cupones y Descuentos', icon: Tag, href: '/admin/cupones' },
    { label: 'Moderación de Reseñas', icon: Star, href: '/admin/resenas' },
    { label: 'Proveedores', icon: Factory, href: '/admin/proveedores' },
    ...(isSuperAdmin
      ? [{ label: 'Usuarios y Roles', icon: ShieldCheck, href: '/admin/usuarios' }]
      : []),
  ].filter((m) => !qLower || m.label.toLowerCase().includes(qLower))

  const hasLiveQuery = query.trim().length >= 2
  const activePedidos = hasLiveQuery ? pedidosRes : []
  const activeClientes = hasLiveQuery ? clientesRes : []
  const activeProductos = hasLiveQuery ? productosRes : []

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-label="Búsqueda rápida admin">
      <div className={styles.palette} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchBar}>
          <Search size={18} className={styles.searchIcon} />
          <input
            ref={inputRef}
            type="text"
            className={styles.input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pedidos, clientes, productos o ir a un módulo..."
          />
          {query && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
            >
              <X size={15} />
            </button>
          )}
          <kbd className={styles.escKey}>ESC</kbd>
        </div>

        <div className={styles.body}>
          {hasLiveQuery && searching && (
            <p className={styles.statusHint}>Buscando en pedidos, clientes e inventario...</p>
          )}

          {activePedidos.length > 0 && (
            <div className={styles.group}>
              <p className={styles.groupTitle}>Pedidos</p>
              {activePedidos.map((p) => (
                <button
                  key={`ped-${p.id}`}
                  type="button"
                  className={styles.item}
                  onClick={() => go(`/admin/pedidos?q=${encodeURIComponent(p.telefono || p.nombre)}`)}
                >
                  <div className={styles.itemIcon}>
                    <Package size={15} />
                  </div>
                  <div className={styles.itemText}>
                    <strong>
                      #{String(p.id).padStart(5, '0')} · {p.nombre}
                    </strong>
                    <span>
                      {p.estado_pago} · {p.estado_envio} · {fmtCOP(p.total)}
                    </span>
                  </div>
                  <ArrowRight size={14} className={styles.arrow} />
                </button>
              ))}
            </div>
          )}

          {activeClientes.length > 0 && (
            <div className={styles.group}>
              <p className={styles.groupTitle}>Clientes</p>
              {activeClientes.map((c) => (
                <button
                  key={`cli-${c.id}`}
                  type="button"
                  className={styles.item}
                  onClick={() => go(`/admin/clientes?q=${encodeURIComponent(c.telefono)}`)}
                >
                  <div className={styles.itemIcon}>
                    <Users size={15} />
                  </div>
                  <div className={styles.itemText}>
                    <strong>{c.nombre}</strong>
                    <span>
                      {c.telefono} · {c.barrio} · {c.total_pedidos} pedidos
                    </span>
                  </div>
                  <ArrowRight size={14} className={styles.arrow} />
                </button>
              ))}
            </div>
          )}

          {activeProductos.length > 0 && (
            <div className={styles.group}>
              <p className={styles.groupTitle}>Productos</p>
              {activeProductos.map((pr) => (
                <button
                  key={`prod-${pr.id}`}
                  type="button"
                  className={styles.item}
                  onClick={() => go(`/admin/inventario?q=${encodeURIComponent(pr.nombre)}`)}
                >
                  <div className={styles.itemIcon}>
                    <Boxes size={15} />
                  </div>
                  <div className={styles.itemText}>
                    <strong>{pr.nombre}</strong>
                    <span>
                      {pr.categoria || 'General'} · {fmtCOP(pr.precio)} · Stock:{' '}
                      {pr.stock === null ? '∞' : pr.stock}
                    </span>
                  </div>
                  <ArrowRight size={14} className={styles.arrow} />
                </button>
              ))}
            </div>
          )}

          {quickActions.length > 0 && (
            <div className={styles.group}>
              <p className={styles.groupTitle}>Acciones Rápidas</p>
              {quickActions.map((act) => {
                const Icon = act.icon
                return (
                  <button
                    key={act.href}
                    type="button"
                    className={styles.item}
                    onClick={() => go(act.href)}
                  >
                    <div className={`${styles.itemIcon} ${styles.itemIconAccent}`}>
                      <Icon size={15} />
                    </div>
                    <div className={styles.itemText}>
                      <strong>{act.label}</strong>
                      <span>{act.sub}</span>
                    </div>
                    <ArrowRight size={14} className={styles.arrow} />
                  </button>
                )
              })}
            </div>
          )}

          {modules.length > 0 && (
            <div className={styles.group}>
              <p className={styles.groupTitle}>Módulos</p>
              <div className={styles.moduleGrid}>
                {modules.map((mod) => {
                  const Icon = mod.icon
                  return (
                    <button
                      key={mod.href}
                      type="button"
                      className={styles.moduleBtn}
                      onClick={() => go(mod.href)}
                    >
                      <Icon size={15} />
                      <span>{mod.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {hasLiveQuery &&
            !searching &&
            activePedidos.length === 0 &&
            activeClientes.length === 0 &&
            activeProductos.length === 0 &&
            quickActions.length === 0 &&
            modules.length === 0 && (
              <p className={styles.empty}>No se encontraron coincidencias para &ldquo;{query}&rdquo;.</p>
            )}
        </div>
      </div>
    </div>
  )
}
