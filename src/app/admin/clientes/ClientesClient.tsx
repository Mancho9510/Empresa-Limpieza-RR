'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Users,
  Crown,
  Search,
  Phone,
  Eye,
  Save,
  Plus,
  Package,
  Calendar,
} from 'lucide-react'
import {
  fetchClientes,
  fetchClienteDetalle,
  patchCliente,
  type ClienteAPI,
  type PedidoAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrLinkButton,
  LrrBadge,
  LrrStatCard,
  LrrSearchInput,
  LrrSectionHeader,
  LrrSelect,
  LrrModal,
  LrrTextInput,
  LrrTextArea,
  LrrEmptyState,
  LrrTable,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import { CLIENT_TIERS, classifyClient } from '@/lib/constants/orders'
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '@/lib/config/brand'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'
import styles from './clientes.module.css'

export default function AdminClientesClient({
  initialSearch = '',
}: {
  initialSearch?: string
}) {
  const [clientes, setClientes] = useState<ClienteAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(initialSearch)
  const [tipo, setTipo] = useState('')

  const [selectedClient, setSelectedClient] = useState<ClienteAPI | null>(null)
  const [clientOrders, setClientOrders] = useState<PedidoAPI[]>([])
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [savingDetail, setSavingDetail] = useState(false)
  const [editForm, setEditForm] = useState({
    nombre: '',
    ciudad: '',
    barrio: '',
    direccion: '',
    notas: '',
  })

  const { toast } = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchClientes({ q: search, tipo })
      if (res.ok) setClientes(res.data)
    } catch {
      toast('Error al cargar clientes', 'error')
    }
    setLoading(false)
  }, [search, tipo, toast])

  useEffect(() => {
    let cancelled = false
    fetchClientes({ q: initialSearch, tipo })
      .then((res) => {
        if (!cancelled && res.ok) setClientes(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar clientes', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tipo, initialSearch, toast])

  const openClientFicha = async (c: ClienteAPI) => {
    setSelectedClient(c)
    setEditForm({
      nombre: c.nombre || '',
      ciudad: c.ciudad || '',
      barrio: c.barrio || '',
      direccion: c.direccion || '',
      notas: c.notas || '',
    })
    setClientOrders([])
    setLoadingDetail(true)
    try {
      const res = await fetchClienteDetalle(c.telefono)
      if (res.ok) {
        if (res.data) {
          setSelectedClient(res.data)
          setEditForm({
            nombre: res.data.nombre || '',
            ciudad: res.data.ciudad || '',
            barrio: res.data.barrio || '',
            direccion: res.data.direccion || '',
            notas: res.data.notas || '',
          })
        }
        setClientOrders(res.pedidos || [])
      }
    } catch {
      toast('No se pudo cargar el historial del cliente', 'error')
    }
    setLoadingDetail(false)
  }

  const handleSaveDetail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClient) return
    setSavingDetail(true)
    try {
      const res = await patchCliente({
        id: selectedClient.id,
        ...editForm,
      })
      if (res.ok && res.data) {
        toast('Ficha del cliente actualizada', 'success')
        setSelectedClient(res.data)
        setClientes((prev) =>
          prev.map((item) => (item.id === res.data.id ? res.data : item))
        )
      } else {
        toast('Error al guardar cambios', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
    setSavingDetail(false)
  }

  const stats = {
    total: clientes.length,
    vip: clientes.filter(
      (c) => classifyClient(c.total_pedidos, Number(c.total_gastado)) === 'VIP'
    ).length,
  }

  const tierOptions = [
    { value: '', label: 'Todos los Tipos' },
    ...CLIENT_TIERS.map((t) => ({ value: t, label: t })),
  ]

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Directorio de Clientes"
        subtitle="Historial de compras, notas internas, recurrencia y segmentación VIP"
        icon={<Users size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <div style={{ minWidth: '170px' }}>
              <LrrSelect
                compact
                searchable={false}
                value={tipo}
                onChange={setTipo}
                options={tierOptions}
                ariaLabel="Filtrar por tipo de cliente"
              />
            </div>
            <LrrSearchInput
              value={search}
              onChange={setSearch}
              onEnter={loadData}
              placeholder="Buscar por nombre, tel..."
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
          marginBottom: '24px',
        }}
      >
        <LrrStatCard
          label="Clientes encontrados"
          value={stats.total}
          icon={<Users size={16} />}
          accent="primary"
        />
        <LrrStatCard
          label="Clientes VIP"
          value={stats.vip}
          icon={<Crown size={16} />}
          accent="warning"
        />
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : clientes.length === 0 ? (
        <LrrEmptyState
          icon={<Users size={28} />}
          title="No se encontraron clientes"
          description="Prueba ajustando la búsqueda o el filtro de segmento."
        />
      ) : (
        <LrrTable containerClassName={styles.tableWrapper} tableClassName={styles.table}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Ubicación</th>
                <th>Última Compra</th>
                <th>Pedidos</th>
                <th>Total Gastado</th>
                <th>Segmento</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => {
                const tier = classifyClient(c.total_pedidos, Number(c.total_gastado))
                const variant =
                  tier === 'VIP' ? 'warning' : tier === 'Recurrente' ? 'success' : 'info'
                return (
                  <tr
                    key={c.id}
                    className={styles.clickableRow}
                    onClick={() => openClientFicha(c)}
                  >
                    <td>
                      <strong>{c.nombre || 'Sin nombre'}</strong>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <a
                        href={buildWhatsAppUrl(c.telefono)}
                        target="_blank"
                        rel="noreferrer"
                        className={`${styles.phoneLink} tabular-nums`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      >
                        <Phone size={13} />
                        {formatWhatsAppDisplay(c.telefono)}
                      </a>
                    </td>
                    <td>
                      {c.barrio} ({c.ciudad})
                    </td>
                    <td>{fmtDateCO(c.ultima_compra)}</td>
                    <td className="tabular-nums">{c.total_pedidos}</td>
                    <td className="tabular-nums">{fmtCOP(c.total_gastado)}</td>
                    <td>
                      <LrrBadge variant={variant}>{tier}</LrrBadge>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <LrrButton
                        variant="ghost"
                        size="sm"
                        leftIcon={<Eye size={14} />}
                        onClick={() => openClientFicha(c)}
                      >
                        Ver ficha
                      </LrrButton>
                    </td>
                  </tr>
                )
              })}
            </tbody>
        </LrrTable>
      )}

      {/* Modal Ficha Detallada de Cliente */}
      <LrrModal
        isOpen={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={selectedClient?.nombre || 'Ficha de Cliente'}
        subtitle={
          selectedClient ? formatWhatsAppDisplay(selectedClient.telefono) : undefined
        }
        icon={<Users size={18} />}
        maxWidth="720px"
        footer={
          selectedClient && (
            <>
              <LrrLinkButton
                href={buildWhatsAppUrl(selectedClient.telefono)}
                external
                variant="whatsapp"
                size="sm"
                leftIcon={<WhatsAppIcon size={15} />}
                style={{ marginRight: 'auto' }}
              >
                Escribir por WhatsApp
              </LrrLinkButton>
              <LrrLinkButton
                href={`/admin/pedidos?pos=1&cliente=${encodeURIComponent(selectedClient.telefono)}`}
                variant="secondary"
                size="sm"
                leftIcon={<Plus size={14} />}
              >
                Nuevo pedido POS
              </LrrLinkButton>
              <LrrButton
                type="submit"
                form="cliente-ficha-form"
                size="sm"
                loading={savingDetail}
                leftIcon={<Save size={14} />}
              >
                Guardar cambios
              </LrrButton>
            </>
          )
        }
      >
        {selectedClient && (
          <div className={styles.fichaWrap}>
            <div className={styles.fichaKpis}>
              <div className={styles.fichaKpi}>
                <span className={styles.fichaKpiLabel}>Pedidos</span>
                <strong className="tabular-nums">{selectedClient.total_pedidos}</strong>
              </div>
              <div className={styles.fichaKpi}>
                <span className={styles.fichaKpiLabel}>Total gastado</span>
                <strong className="tabular-nums">{fmtCOP(selectedClient.total_gastado)}</strong>
              </div>
              <div className={styles.fichaKpi}>
                <span className={styles.fichaKpiLabel}>Segmento</span>
                <LrrBadge
                  variant={
                    classifyClient(selectedClient.total_pedidos, Number(selectedClient.total_gastado)) === 'VIP'
                      ? 'warning'
                      : classifyClient(selectedClient.total_pedidos, Number(selectedClient.total_gastado)) === 'Recurrente'
                      ? 'success'
                      : 'info'
                  }
                >
                  {classifyClient(selectedClient.total_pedidos, Number(selectedClient.total_gastado))}
                </LrrBadge>
              </div>
              <div className={styles.fichaKpi}>
                <span className={styles.fichaKpiLabel}>Última compra</span>
                <strong style={{ fontSize: '0.85rem' }}>
                  {fmtDateCO(selectedClient.ultima_compra)}
                </strong>
              </div>
            </div>

            <form id="cliente-ficha-form" onSubmit={handleSaveDetail} className={styles.fichaForm}>
              <LrrTextInput
                label="Nombre"
                value={editForm.nombre}
                onChange={(v) => setEditForm({ ...editForm, nombre: v })}
                required
              />
              <LrrTextInput
                label="Ciudad"
                value={editForm.ciudad}
                onChange={(v) => setEditForm({ ...editForm, ciudad: v })}
              />
              <LrrTextInput
                label="Barrio"
                value={editForm.barrio}
                onChange={(v) => setEditForm({ ...editForm, barrio: v })}
              />
              <LrrTextInput
                label="Dirección"
                value={editForm.direccion}
                onChange={(v) => setEditForm({ ...editForm, direccion: v })}
              />
              <div style={{ gridColumn: '1 / -1' }}>
                <LrrTextArea
                  label="Notas internas (preferencias, portería, horarios)"
                  rows={2}
                  value={editForm.notas}
                  onChange={(v) => setEditForm({ ...editForm, notas: v })}
                  placeholder="Ej: Prefiere aromas cítricos, entregar después de 2 PM..."
                />
              </div>
            </form>

            <div className={styles.fichaOrders}>
              <h4 className={styles.fichaOrdersTitle}>
                <Package size={15} color="var(--color-primary)" /> Historial de pedidos (
                {clientOrders.length})
              </h4>

              {loadingDetail ? (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>
                  Cargando pedidos...
                </p>
              ) : clientOrders.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>
                  Sin pedidos registrados para este teléfono.
                </p>
              ) : (
                <div className={styles.ordersList}>
                  {clientOrders.map((ord) => (
                    <div key={ord.id} className={styles.orderRow}>
                      <div className={styles.orderRowLeft}>
                        <strong className="tabular-nums">
                          #{String(ord.id).padStart(5, '0')}
                        </strong>
                        <span className={styles.orderDate}>
                          <Calendar size={11} /> {fmtDateCO(ord.fecha, { withTime: true })}
                        </span>
                      </div>
                      <div className={styles.orderRowBadges}>
                        <LrrBadge
                          variant={
                            ord.estado_pago === 'PAGADO'
                              ? 'success'
                              : ord.estado_pago === 'CANCELADO'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {ord.estado_pago}
                        </LrrBadge>
                        <LrrBadge variant="neutral">{ord.estado_envio}</LrrBadge>
                        <strong className="tabular-nums" style={{ color: 'var(--color-primary)' }}>
                          {fmtCOP(ord.total)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </LrrModal>
    </div>
  )
}
