'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Star,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  MessageSquare,
  Phone,
} from 'lucide-react'
import {
  fetchResenasAdmin,
  patchResena,
  deleteResena,
  type CalificacionAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrCard,
  LrrBadge,
  LrrStatCard,
  LrrSectionHeader,
  LrrTabs,
  LrrConfirmModal,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '@/lib/config/brand'
import { fmtDateCO } from '@/lib/utils/format'
import styles from './resenas.module.css'

type ReviewFilter = 'todas' | 'aprobadas' | 'ocultas'

export default function ResenasClient() {
  const [resenas, setResenas] = useState<CalificacionAPI[]>([])
  const [stats, setStats] = useState({ total: 0, aprobadas: 0, ocultas: 0, avg: 0 })
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<ReviewFilter>('todas')
  const [toDelete, setToDelete] = useState<CalificacionAPI | null>(null)
  const { toast } = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchResenasAdmin()
      if (res.ok) {
        setResenas(res.data)
        setStats(res.stats)
      }
    } catch {
      toast('Error al cargar reseñas', 'error')
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    let cancelled = false
    fetchResenasAdmin()
      .then((res) => {
        if (!cancelled && res.ok) {
          setResenas(res.data)
          setStats(res.stats)
        }
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar reseñas', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [toast])

  const handleToggle = async (r: CalificacionAPI) => {
    const next = r.aprobado === false
    try {
      const res = await patchResena(r.id, next)
      if (res.ok) {
        toast(next ? 'Reseña aprobada y visible en tienda' : 'Reseña ocultada', 'success')
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        await loadData()
      }
    } catch {
      toast('Error al actualizar reseña', 'error')
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      const res = await deleteResena(toDelete.id)
      if (res.ok) {
        toast('Reseña eliminada', 'success')
        setToDelete(null)
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        await loadData()
      }
    } catch {
      toast('Error al eliminar', 'error')
    }
  }

  const filtered = useMemo(() => {
    if (tab === 'aprobadas') return resenas.filter((r) => r.aprobado !== false)
    if (tab === 'ocultas') return resenas.filter((r) => r.aprobado === false)
    return resenas
  }, [resenas, tab])

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Moderación de Reseñas"
        subtitle="Aprueba, oculta o elimina comentarios de clientes en la tienda"
        icon={<Star size={20} />}
      />

      <div className={styles.statsGrid}>
        <LrrStatCard label="Total Reseñas" value={stats.total} icon={<MessageSquare size={16} />} accent="primary" />
        <LrrStatCard label="Calificación Promedio" value={`${stats.avg} ★`} icon={<Star size={16} />} accent="warning" />
        <LrrStatCard label="Aprobadas" value={stats.aprobadas} icon={<CheckCircle2 size={16} />} accent="success" />
        <LrrStatCard label="Ocultas" value={stats.ocultas} icon={<EyeOff size={16} />} accent="danger" />
      </div>

      <div style={{ marginBottom: '18px' }}>
        <LrrTabs<ReviewFilter>
          activeId={tab}
          onChange={setTab}
          tabs={[
            { id: 'todas', label: `Todas (${stats.total})` },
            { id: 'aprobadas', label: `Aprobadas (${stats.aprobadas})` },
            { id: 'ocultas', label: `Ocultas (${stats.ocultas})` },
          ]}
        />
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : filtered.length === 0 ? (
        <LrrEmptyState
          icon={<Star size={28} />}
          title="No hay reseñas en esta categoría"
          description="Las calificaciones enviadas por los clientes aparecerán aquí."
        />
      ) : (
        <div className={styles.list}>
          {filtered.map((r) => {
            const isApproved = r.aprobado !== false
            return (
              <LrrCard key={r.id} padding="18px" className={styles.reviewCard}>
                <div className={styles.cardTop}>
                  <div className={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={16}
                        fill={n <= r.estrellas ? '#F59E0B' : 'transparent'}
                        color={n <= r.estrellas ? '#F59E0B' : 'var(--border-strong)'}
                      />
                    ))}
                    <LrrBadge variant={isApproved ? 'success' : 'warning'}>
                      {isApproved ? 'Visible' : 'Oculta'}
                    </LrrBadge>
                  </div>

                  <span className={styles.date}>
                    {fmtDateCO(r.fecha || r.created_at, { withTime: true })}
                  </span>
                </div>

                <p className={styles.comment}>
                  {r.comentario || <em>Sin comentario escrito</em>}
                </p>

                <div className={styles.cardBottom}>
                  <div>
                    {r.telefono ? (
                      <a
                        href={buildWhatsAppUrl(r.telefono)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.phoneLink}
                      >
                        <Phone size={13} /> {formatWhatsAppDisplay(r.telefono)}
                      </a>
                    ) : (
                      <span className={styles.anonTag}>Cliente anónimo</span>
                    )}
                  </div>

                  <div className={styles.actions}>
                    <LrrButton
                      size="sm"
                      variant={isApproved ? 'secondary' : 'accent'}
                      leftIcon={isApproved ? <EyeOff size={14} /> : <Eye size={14} />}
                      onClick={() => handleToggle(r)}
                    >
                      {isApproved ? 'Ocultar' : 'Aprobar'}
                    </LrrButton>
                    <LrrButton
                      size="sm"
                      variant="danger"
                      leftIcon={<Trash2 size={14} />}
                      onClick={() => setToDelete(r)}
                    >
                      Eliminar
                    </LrrButton>
                  </div>
                </div>
              </LrrCard>
            )
          })}
        </div>
      )}

      <LrrConfirmModal
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar reseña"
        message="¿Seguro que deseas eliminar permanentemente esta reseña?"
        confirmText="Eliminar"
        variant="danger"
      />
    </div>
  )
}
