'use client'

import { useState, useEffect, useCallback } from 'react'
import { Users, Crown, Search, Phone } from 'lucide-react'
import { fetchClientes, type ClienteAPI } from '@/lib/store/api-client'
import {
  LrrButton,
  LrrBadge,
  LrrStatCard,
  LrrSearchInput,
  LrrSectionHeader,
  LrrSelect,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import { CLIENT_TIERS, classifyClient } from '@/lib/constants/orders'
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '@/lib/config/brand'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'
import styles from './clientes.module.css'

export default function AdminClientesClient() {
  const [clientes, setClientes] = useState<ClienteAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tipo, setTipo] = useState('')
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
    fetchClientes({ q: '', tipo })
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
  }, [tipo, toast])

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
        subtitle="Historial de compras, recurrencia y segmentación VIP"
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
        <div className={`lrr-card ${styles.tableWrapper}`} style={{ padding: 0 }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Ubicación</th>
                <th>Última Compra</th>
                <th>Pedidos</th>
                <th>Total Gastado</th>
                <th>Segmento</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => {
                const tier = classifyClient(c.total_pedidos, Number(c.total_gastado))
                const variant =
                  tier === 'VIP' ? 'warning' : tier === 'Recurrente' ? 'success' : 'info'
                return (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.nombre || 'Sin nombre'}</strong>
                    </td>
                    <td>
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
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
