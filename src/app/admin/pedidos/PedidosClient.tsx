'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Package,
  Search,
  Archive,
  RotateCcw,
  FileText,
  XCircle,
  Phone,
  MapPin,
  CreditCard,
  Plus,
  CheckCircle2,
  LayoutList,
  Columns3,
  ArrowRight,
} from 'lucide-react'
import { fetchPedidos, postAccionPedido, type PedidoAPI } from '@/lib/store/api-client'
import {
  LrrButton,
  LrrLinkButton,
  LrrCard,
  LrrBadge,
  LrrList,
  LrrListItem,
  LrrSearchInput,
  LrrSectionHeader,
  LrrTabs,
  LrrSelect,
  LrrConfirmModal,
  LrrEmptyState,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import PosOrderModal from '@/components/admin/PosOrderModal'
import { BRAND_NAME, buildWhatsAppUrl, formatWhatsAppDisplay } from '@/lib/config/brand'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
  SHIPPING_FLOW_STEPS,
  SHIPPING_STATUSES,
} from '@/lib/constants/orders'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'
import styles from './pedidos.module.css'

type PendingAction = {
  id: number
  accion: 'archivar_pedido' | 'recuperar_pedido' | 'cancelar_pedido'
  title: string
  message: string
  variant: 'danger' | 'warning' | 'primary'
}

interface AdminPedidosClientProps {
  initialQuery?: string
  initialPago?: string
  openPosInitially?: boolean
  initialClientPhone?: string
}

function buildOrderNotifyMessage(p: PedidoAPI): string {
  const num = String(p.id).padStart(5, '0')
  if (p.estado_pago === 'PENDIENTE') {
    return `Hola ${p.nombre}, te saludamos de *${BRAND_NAME}*. Tu pedido *#${num}* por *${fmtCOP(p.total)} COP* está registrado y pendiente de validación de pago. ¿Nos envías el comprobante por aquí para despacharlo?`
  }
  if (p.estado_envio === 'En camino') {
    return `Hola ${p.nombre} 🚚, ¡buenas noticias! Tu pedido *#${num}* de *${BRAND_NAME}* ya va *en camino* hacia ${p.direccion} (${p.barrio}).`
  }
  if (p.estado_envio === 'En preparación') {
    return `Hola ${p.nombre}, ya confirmamos tu pago y estamos *preparando* tu pedido *#${num}* de *${BRAND_NAME}*. Te avisaremos apenas salga a despacho.`
  }
  if (p.estado_envio === 'Entregado') {
    return `Hola ${p.nombre}, esperamos que disfrutes tus productos de *${BRAND_NAME}* (Pedido *#${num}*). ¡Gracias por tu compra!`
  }
  return `Hola ${p.nombre}, te contactamos de *${BRAND_NAME}* respecto a tu pedido *#${num}* (${fmtCOP(p.total)} COP).`
}

export default function AdminPedidosClient({
  initialQuery = '',
  initialPago = '',
  openPosInitially = false,
  initialClientPhone = '',
}: AdminPedidosClientProps) {
  const [pedidos, setPedidos] = useState<PedidoAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(initialQuery)
  const [pagoFilter, setPagoFilter] = useState(initialPago)
  const [tab, setTab] = useState<'activos' | 'archivados'>('activos')
  const [viewMode, setViewMode] = useState<'lista' | 'kanban'>('lista')
  const [posOpen, setPosOpen] = useState(openPosInitially)
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const { toast } = useToast()

  const archivados = tab === 'archivados'

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {
        archivado: String(archivados),
        q: search,
      }
      if (pagoFilter) params.estado_pago = pagoFilter
      const res = await fetchPedidos(params)
      if (res.ok) setPedidos(res.data)
    } catch {
      toast('Error al cargar pedidos', 'error')
    }
    setLoading(false)
  }, [archivados, search, pagoFilter, toast])

  useEffect(() => {
    let cancelled = false
    const params: Record<string, string> = {
      archivado: String(archivados),
      q: initialQuery,
    }
    if (pagoFilter) params.estado_pago = pagoFilter
    fetchPedidos(params)
      .then((res) => {
        if (!cancelled && res.ok) setPedidos(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar pedidos', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [archivados, pagoFilter, initialQuery, toast])

  const handleEstado = async (id: number, campo: 'estado_pago' | 'estado_envio', valor: string) => {
    try {
      const res = await postAccionPedido('actualizar_estado', { id, campo, valor })
      if (res.ok) {
        toast(`Estado actualizado: ${valor}`, 'success')
        setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, [campo]: valor } : p)))
        window.dispatchEvent(new Event('lrr-admin-refresh'))
      } else {
        toast('Error al actualizar', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
  }

  const executeConfirmedAction = async () => {
    if (!confirmAction) return
    setActionLoading(true)
    try {
      const res = await postAccionPedido(confirmAction.accion, { id: confirmAction.id })
      if (res.ok) {
        toast('Acción completada', 'success')
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        await loadData()
      } else {
        toast('Error en la acción', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
    setActionLoading(false)
  }

  const normalizeShipping = (raw: string) => {
    if ((SHIPPING_STATUSES as readonly string[]).includes(raw)) return raw
    if (raw === 'Enviado') return 'En camino'
    return 'Recibido'
  }

  const paymentOptions = PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))
  const shippingOptions = SHIPPING_STATUSES.map((s) => ({ value: s, label: s }))

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Gestión de Pedidos"
        subtitle="Valida pagos, registra pedidos instantáneos POS y controla despachos"
        icon={<Package size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <LrrSearchInput
              value={search}
              onChange={setSearch}
              onEnter={loadData}
              placeholder="Buscar por nombre, tel, barrio..."
              compact
            />
            <LrrButton
              variant="secondary"
              size="sm"
              leftIcon={<Search size={15} />}
              onClick={loadData}
            >
              Buscar
            </LrrButton>
            <LrrButton
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => setPosOpen(true)}
              id="btn-open-pos"
            >
              Nuevo Pedido (POS)
            </LrrButton>
          </div>
        }
      />

      {/* Toolbar de Tabs, Filtros de Pago y Vista */}
      <div className={styles.toolbar}>
        <LrrTabs<'activos' | 'archivados'>
          activeId={tab}
          onChange={setTab}
          tabs={[
            { id: 'activos', label: 'Pedidos Activos', icon: <Package size={14} /> },
            { id: 'archivados', label: 'Archivados', icon: <Archive size={14} /> },
          ]}
        />

        <div className={styles.pagoChips}>
          {[
            { value: '', label: 'Todos' },
            { value: 'PENDIENTE', label: 'Pendientes de pago' },
            { value: 'PAGADO', label: 'Pagados' },
            { value: 'CANCELADO', label: 'Cancelados' },
          ].map((chip) => (
            <button
              key={chip.value || 'all'}
              type="button"
              className={`${styles.filterChip} ${pagoFilter === chip.value ? styles.filterChipActive : ''}`}
              onClick={() => setPagoFilter(chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <LrrTabs<'lista' | 'kanban'>
          activeId={viewMode}
          onChange={setViewMode}
          tabs={[
            { id: 'lista', label: 'Lista', icon: <LayoutList size={14} /> },
            { id: 'kanban', label: 'Pipeline', icon: <Columns3 size={14} /> },
          ]}
        />
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : pedidos.length === 0 ? (
        <LrrEmptyState
          icon={<Package size={28} />}
          title="No se encontraron pedidos"
          description={
            search || pagoFilter
              ? 'Intenta ajustando la búsqueda o el filtro de pago.'
              : archivados
              ? 'No hay pedidos archivados en este momento.'
              : 'Aún no hay pedidos activos registrados.'
          }
          action={
            <LrrButton leftIcon={<Plus size={15} />} onClick={() => setPosOpen(true)}>
              Registrar Pedido (POS)
            </LrrButton>
          }
        />
      ) : viewMode === 'kanban' ? (
        <div className={styles.kanbanGrid}>
          {SHIPPING_FLOW_STEPS.map((step, stepIndex) => {
            const colPedidos = pedidos.filter(
              (p) => normalizeShipping(p.estado_envio) === step.key && p.estado_pago !== 'CANCELADO'
            )
            const nextStep = SHIPPING_FLOW_STEPS[stepIndex + 1]

            return (
              <div key={step.key} className={styles.kanbanCol}>
                <div className={styles.kanbanHeader} style={{ borderTopColor: step.color }}>
                  <strong>{step.label}</strong>
                  <LrrBadge variant={step.badgeVariant}>{colPedidos.length}</LrrBadge>
                </div>

                <div className={styles.kanbanList}>
                  {colPedidos.length === 0 ? (
                    <p className={styles.kanbanEmpty}>Sin pedidos</p>
                  ) : (
                    colPedidos.map((p) => (
                      <LrrCard key={p.id} className={styles.kanbanCard} padding="0">
                        <div className={styles.kanbanCardTop}>
                          <strong className="tabular-nums">
                            #{String(p.id).padStart(5, '0')} · {p.nombre}
                          </strong>
                          <LrrBadge
                            variant={p.estado_pago === 'PAGADO' ? 'success' : 'warning'}
                          >
                            {p.estado_pago}
                          </LrrBadge>
                        </div>

                        <p className={styles.kanbanMeta}>
                          {p.barrio} · {PAYMENT_METHOD_LABELS[p.pago] || p.pago}
                        </p>
                        <p className={`${styles.kanbanPrice} tabular-nums`}>
                          {fmtCOP(p.total)} COP
                        </p>

                        <div className={styles.kanbanActions}>
                          {p.estado_pago === 'PENDIENTE' && (
                            <LrrButton
                              size="sm"
                              variant="accent"
                              leftIcon={<CheckCircle2 size={13} />}
                              onClick={() => handleEstado(p.id, 'estado_pago', 'PAGADO')}
                            >
                              Validar Pago
                            </LrrButton>
                          )}
                          {nextStep && (
                            <LrrButton
                              size="sm"
                              variant="secondary"
                              rightIcon={<ArrowRight size={13} />}
                              onClick={() => handleEstado(p.id, 'estado_envio', nextStep.key)}
                            >
                              {nextStep.label}
                            </LrrButton>
                          )}
                          <LrrLinkButton
                            href={buildWhatsAppUrl(p.telefono, buildOrderNotifyMessage(p))}
                            external
                            variant="whatsapp"
                            size="sm"
                            title="Notificar por WhatsApp"
                            leftIcon={<WhatsAppIcon size={13} />}
                          />
                        </div>
                      </LrrCard>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className={styles.grid}>
          {pedidos.map((p) => {
            const safeShipping = normalizeShipping(p.estado_envio)

            return (
              <LrrCard key={p.id} className={styles.card} padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 className="tabular-nums" style={{ margin: 0 }}>
                        #{String(p.id).padStart(5, '0')} · {p.nombre}
                      </h3>
                      <LrrBadge
                        variant={
                          p.estado_pago === 'PAGADO'
                            ? 'success'
                            : p.estado_pago === 'CANCELADO'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {p.estado_pago}
                      </LrrBadge>
                    </div>
                    <p className={styles.date}>{fmtDateCO(p.fecha, { withTime: true })}</p>
                  </div>

                  <div className={styles.badges} style={{ minWidth: '280px', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: '132px', flex: 1 }}>
                      <LrrSelect
                        compact
                        searchable={false}
                        ariaLabel="Estado de pago"
                        value={p.estado_pago}
                        options={paymentOptions}
                        onChange={(val) => handleEstado(p.id, 'estado_pago', val)}
                      />
                    </div>
                    <div style={{ minWidth: '150px', flex: 1 }}>
                      <LrrSelect
                        compact
                        searchable={false}
                        ariaLabel="Estado de envío"
                        value={safeShipping}
                        options={shippingOptions}
                        onChange={(val) => handleEstado(p.id, 'estado_envio', val)}
                      />
                    </div>
                  </div>
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.infoCol}>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Phone size={14} color="var(--color-primary)" />
                      <a
                        href={buildWhatsAppUrl(p.telefono)}
                        target="_blank"
                        rel="noreferrer"
                        className="tabular-nums"
                      >
                        {formatWhatsAppDisplay(p.telefono)}
                      </a>
                    </p>
                    <p style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                      <MapPin size={14} color="var(--color-primary)" style={{ marginTop: '3px', flexShrink: 0 }} />
                      <span>
                        {p.direccion}
                        {p.casa ? `, ${p.casa}` : ''}, {p.barrio} ({p.ciudad})
                      </span>
                    </p>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CreditCard size={14} color="var(--color-primary)" />
                      <span>{PAYMENT_METHOD_LABELS[p.pago] || p.pago}</span>
                    </p>
                  </div>

                  <div className={styles.itemsCol}>
                    <strong>Productos</strong>
                    <LrrList variant="compact" className={styles.prodList}>
                      {p.productos_json && p.productos_json.length > 0 ? (
                        p.productos_json.map((item, idx) => (
                          <LrrListItem key={`${item.id}-${idx}`} className="tabular-nums">
                            {item.qty}× {item.nombre}{' '}
                            <span style={{ color: 'var(--text-tertiary)' }}>({fmtCOP(item.precio)})</span>
                          </LrrListItem>
                        ))
                      ) : (
                        <LrrListItem>{p.productos}</LrrListItem>
                      )}
                    </LrrList>
                    <div className={styles.totalRow}>
                      <span>Total</span>
                      <span className="tabular-nums">{fmtCOP(p.total)}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.cardActions} style={{ flexWrap: 'wrap' }}>
                  {p.estado_pago === 'PENDIENTE' && (
                    <LrrButton
                      variant="accent"
                      size="sm"
                      leftIcon={<CheckCircle2 size={14} />}
                      onClick={() => handleEstado(p.id, 'estado_pago', 'PAGADO')}
                    >
                      Validar Pago
                    </LrrButton>
                  )}

                  <LrrLinkButton
                    href={buildWhatsAppUrl(p.telefono, buildOrderNotifyMessage(p))}
                    external
                    variant="whatsapp"
                    size="sm"
                    leftIcon={<WhatsAppIcon size={14} />}
                  >
                    Notificar WhatsApp
                  </LrrLinkButton>

                  <LrrButton
                    variant="secondary"
                    size="sm"
                    leftIcon={<FileText size={14} />}
                    onClick={async () => {
                      const { generarFacturaPDF } = await import('@/lib/utils/pdfGenerator')
                      const blob = await generarFacturaPDF(p)

                      const fd = new FormData()
                      fd.append('file', blob)
                      fd.append('pedidoId', String(p.id))

                      const url = URL.createObjectURL(blob)
                      window.open(url, '_blank')

                      fetch('/api/facturas', { method: 'POST', body: fd }).catch(() => {})
                    }}
                  >
                    Generar Factura
                  </LrrButton>

                  {!archivados ? (
                    <LrrButton
                      variant="ghost"
                      size="sm"
                      leftIcon={<Archive size={14} />}
                      onClick={() =>
                        setConfirmAction({
                          id: p.id,
                          accion: 'archivar_pedido',
                          title: 'Archivar pedido',
                          message: `¿Deseas archivar el pedido #${p.id} de ${p.nombre}?`,
                          variant: 'primary',
                        })
                      }
                    >
                      Archivar
                    </LrrButton>
                  ) : (
                    <LrrButton
                      variant="primary"
                      size="sm"
                      leftIcon={<RotateCcw size={14} />}
                      onClick={() =>
                        setConfirmAction({
                          id: p.id,
                          accion: 'recuperar_pedido',
                          title: 'Restaurar pedido',
                          message: `¿Deseas restaurar el pedido #${p.id} a pedidos activos?`,
                          variant: 'primary',
                        })
                      }
                    >
                      Restaurar
                    </LrrButton>
                  )}

                  {p.estado_pago !== 'CANCELADO' && (
                    <LrrButton
                      variant="danger"
                      size="sm"
                      leftIcon={<XCircle size={14} />}
                      onClick={() =>
                        setConfirmAction({
                          id: p.id,
                          accion: 'cancelar_pedido',
                          title: 'Cancelar pedido',
                          message: `¿Confirmas cancelar el pedido #${p.id} de ${p.nombre}? Esta acción marcará pago y envío como cancelados.`,
                          variant: 'danger',
                        })
                      }
                    >
                      Cancelar Pedido
                    </LrrButton>
                  )}
                </div>
              </LrrCard>
            )
          })}
        </div>
      )}

      <PosOrderModal
        isOpen={posOpen}
        onClose={() => setPosOpen(false)}
        onCreated={loadData}
        initialClientPhone={initialClientPhone}
      />

      <LrrConfirmModal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeConfirmedAction}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        variant={confirmAction?.variant || 'primary'}
        loading={actionLoading}
      />
    </div>
  )
}
