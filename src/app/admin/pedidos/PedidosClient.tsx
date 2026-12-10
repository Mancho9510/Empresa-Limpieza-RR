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
} from 'lucide-react'
import { fetchPedidos, postAccionPedido, type PedidoAPI } from '@/lib/store/api-client'
import {
  LrrButton,
  LrrCard,
  LrrBadge,
  LrrSearchInput,
  LrrSectionHeader,
  LrrTabs,
  LrrSelect,
  LrrConfirmModal,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '@/lib/config/brand'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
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

export default function AdminPedidosClient() {
  const [pedidos, setPedidos] = useState<PedidoAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'activos' | 'archivados'>('activos')
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const { toast } = useToast()

  const archivados = tab === 'archivados'

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchPedidos({ archivado: String(archivados), q: search })
      if (res.ok) setPedidos(res.data)
    } catch {
      toast('Error al cargar pedidos', 'error')
    }
    setLoading(false)
  }, [archivados, search, toast])

  useEffect(() => {
    loadData()
  }, [archivados]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleEstado = async (id: number, campo: 'estado_pago' | 'estado_envio', valor: string) => {
    try {
      const res = await postAccionPedido('actualizar_estado', { id, campo, valor })
      if (res.ok) {
        toast(`Estado actualizado: ${valor}`, 'success')
        setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, [campo]: valor } : p)))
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
        await loadData()
      } else {
        toast('Error en la acción', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
    setActionLoading(false)
  }

  const paymentOptions = PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))
  const shippingOptions = SHIPPING_STATUSES.map((s) => ({ value: s, label: s }))

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Gestión de Pedidos"
        subtitle="Administra estados de pago, despacho, facturación y archivo"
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
          </div>
        }
      />

      <div style={{ marginBottom: '20px' }}>
        <LrrTabs<'activos' | 'archivados'>
          activeId={tab}
          onChange={setTab}
          tabs={[
            { id: 'activos', label: 'Pedidos Activos', icon: <Package size={14} /> },
            { id: 'archivados', label: 'Archivados', icon: <Archive size={14} /> },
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
            search
              ? 'Intenta con otro nombre o número de teléfono.'
              : archivados
              ? 'No hay pedidos archivados en este momento.'
              : 'Aún no hay pedidos activos registrados.'
          }
        />
      ) : (
        <div className={styles.grid}>
          {pedidos.map((p) => {
            const safeShipping = (SHIPPING_STATUSES as readonly string[]).includes(p.estado_envio)
              ? p.estado_envio
              : p.estado_envio === 'Pendiente'
              ? 'Recibido'
              : p.estado_envio === 'Enviado'
              ? 'En camino'
              : 'Recibido'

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
                    <ul className={styles.prodList}>
                      {p.productos_json && p.productos_json.length > 0 ? (
                        p.productos_json.map((item, idx) => (
                          <li key={`${item.id}-${idx}`} className="tabular-nums">
                            {item.qty}× {item.nombre}{' '}
                            <span style={{ color: 'var(--text-tertiary)' }}>({fmtCOP(item.precio)})</span>
                          </li>
                        ))
                      ) : (
                        <li>{p.productos}</li>
                      )}
                    </ul>
                    <div className={styles.totalRow}>
                      <span>Total</span>
                      <span className="tabular-nums">{fmtCOP(p.total)}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.cardActions} style={{ flexWrap: 'wrap' }}>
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
