'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  Search,
  Star,
  ArrowLeft,
  Inbox,
  Send,
} from 'lucide-react'
import {
  LrrButton,
  LrrCard,
  LrrBadge,
  LrrEmptyState,
  LrrTextInput,
  LrrTextArea,
  useToast,
} from '@/components/ui'
import {
  PAYMENT_METHOD_LABELS,
  SHIPPING_FLOW_STEPS,
} from '@/lib/constants/orders'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'
import styles from './PedidosClient.module.css'

const STEP_ICON = {
  Recibido: Inbox,
  'En preparación': Clock,
  'En camino': Truck,
  Entregado: CheckCircle2,
} as const

interface TrackingOrder {
  id: number
  fecha: string
  total: number
  pago: string
  estado_pago: string
  estado_envio: string
  productos_json?: Array<{ id?: string; nombre: string; tamano?: string; qty?: number; cantidad?: number }>
}

function getStepIndex(estado: string): number {
  const normalized = estado === 'Pendiente' ? 'Recibido' : estado === 'Enviado' ? 'En camino' : estado
  return SHIPPING_FLOW_STEPS.findIndex((e) => e.key === normalized)
}

function getStatusBadgeVariant(estado: string): 'danger' | 'success' | 'primary' | 'warning' | 'neutral' {
  if (estado === 'Cancelado' || estado === 'CANCELADO') return 'danger'
  if (estado === 'Entregado') return 'success'
  if (estado === 'En camino' || estado === 'Enviado') return 'primary'
  if (estado === 'En preparación') return 'warning'
  return 'neutral'
}

function ReviewForm({ onSuccess }: { onSuccess?: () => void }) {
  const [estrellas, setEstrellas] = useState(5)
  const [comentario, setComentario] = useState('')
  const [telefono, setTelefono] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/resenas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estrellas, comentario, telefono }),
      })
      const data = await res.json()
      if (data.ok) {
        setSent(true)
        toast('¡Gracias por tu reseña!', 'success')
        onSuccess?.()
      } else {
        toast(data.error || 'Error al enviar', 'error')
      }
    } catch {
      toast('Error de conexión', 'error')
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className={styles.reviewSent} style={{ justifyContent: 'center' }}>
        <CheckCircle2 size={20} color="var(--color-success)" />
        <p>¡Gracias por tu calificación! La compartiremos con otros clientes.</p>
      </div>
    )
  }

  return (
    <form className={styles.reviewForm} onSubmit={handleSubmit}>
      <p className={styles.reviewTitle} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
        <Star size={16} color="var(--color-amber)" fill="var(--color-amber)" /> Deja tu reseña
      </p>

      <div className={styles.starPicker}>
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setEstrellas(s)}
            aria-label={`${s} estrellas`}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px' }}
          >
            <Star
              size={24}
              fill={s <= estrellas ? 'var(--color-amber)' : 'transparent'}
              color={s <= estrellas ? 'var(--color-amber)' : 'var(--border-strong)'}
            />
          </button>
        ))}
        <span className={`${styles.starLabel} tabular-nums`}>{estrellas} / 5</span>
      </div>

      <LrrTextArea
        placeholder="Cuéntanos tu experiencia con Limpieza RR..."
        value={comentario}
        onChange={setComentario}
        rows={3}
        maxLength={500}
        required
      />

      <LrrTextInput
        type="tel"
        placeholder="Tu teléfono (opcional, para verificar)"
        value={telefono}
        onChange={setTelefono}
        maxLength={15}
      />

      <LrrButton
        type="submit"
        loading={loading}
        leftIcon={<Send size={15} />}
        style={{ alignSelf: 'flex-end' }}
      >
        Enviar reseña
      </LrrButton>
    </form>
  )
}

export default function PedidosClient() {
  const [telefono, setTelefono] = useState('')
  const [pedidos, setPedidos] = useState<TrackingOrder[]>([])
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [expandedReview, setExpandedReview] = useState<number | null>(null)
  const { toast } = useToast()

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = telefono.replace(/[^0-9]/g, '')
    if (clean.length < 7) {
      toast('Ingresa al menos 7 dígitos de tu teléfono', 'warning')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/pedidos/tracking?telefono=${clean}`)
      const data = await res.json()

      if (data.ok) {
        setPedidos(data.data || [])
        setSearched(true)
        if ((data.data || []).length === 0) {
          toast('No encontramos pedidos con este número', 'warning')
        }
      } else {
        toast(data.error || 'No pudimos consultar tus pedidos', 'error')
      }
    } catch {
      toast('Error de conexión', 'error')
    }
    setLoading(false)
  }

  return (
    <div className={styles.page}>
      <div className={`container ${styles.wrap}`}>
        <div className={styles.header}>
          <Link href="/" className={styles.back}>
            <ArrowLeft size={15} /> Volver a la tienda
          </Link>
          <h1 className={styles.title} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '10px', width: '100%' }}>
            <Package size={28} color="var(--color-primary)" /> Rastrear mi pedido
          </h1>
          <p className={styles.subtitle}>
            Ingresa el número de WhatsApp con el que hiciste tu pedido para ver su estado en tiempo real.
          </p>
        </div>

        <form onSubmit={handleSearch} className={styles.searchForm}>
          <input
            type="tel"
            placeholder="Ej: 3001234567"
            className="form-input"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            required
            id="telefono-rastreo"
          />
          <LrrButton
            type="submit"
            loading={loading}
            leftIcon={<Search size={16} />}
            id="btn-rastrear"
          >
            Rastrear
          </LrrButton>
        </form>

        {searched && pedidos.length === 0 && (
          <LrrEmptyState
            icon={<Search size={28} />}
            title="No encontramos pedidos"
            description="Verifica que el número sea el mismo con el que realizaste tu compra."
            action={
              <Link href="/#productos" className="btn btn-primary">
                Hacer un pedido
              </Link>
            }
          />
        )}

        <div className={styles.pedidosList}>
          {pedidos.map((p) => {
            const stepIdx = getStepIndex(p.estado_envio)
            const isCancelled = p.estado_envio === 'Cancelado' || p.estado_envio === 'CANCELADO'
            const isDelivered = p.estado_envio === 'Entregado'

            return (
              <LrrCard key={p.id} className={styles.pedidoCard} padding="24px">
                <div className={styles.pedidoHeader}>
                  <div>
                    <span className={`${styles.pedidoId} tabular-nums`}>
                      Pedido #{String(p.id).padStart(5, '0')}
                    </span>
                    <span className={styles.pedidoDate}>
                      {fmtDateCO(p.fecha, { weekday: true })}
                    </span>
                  </div>
                  <div className={styles.pedidoRight}>
                    <span className={`${styles.pedidoTotal} tabular-nums`}>
                      {fmtCOP(p.total)}
                    </span>
                    <span className={styles.pedidoPago}>
                      {PAYMENT_METHOD_LABELS[p.pago] || p.pago}
                    </span>
                  </div>
                </div>

                <div>
                  <LrrBadge
                    variant={getStatusBadgeVariant(p.estado_envio)}
                    icon={isCancelled ? <XCircle size={13} /> : <Truck size={13} />}
                  >
                    {isCancelled ? 'CANCELADO' : p.estado_envio.toUpperCase()}
                  </LrrBadge>
                </div>

                {!isCancelled && (
                  <div className={styles.progressWrap}>
                    {SHIPPING_FLOW_STEPS.map((step, idx) => {
                      const done = idx <= stepIdx
                      const active = idx === stepIdx
                      const StepIcon = STEP_ICON[step.key]
                      return (
                        <div key={step.key} className={styles.progressStep}>
                          <div
                            className={`${styles.progressCircle} ${done ? styles.progressDone : ''} ${active ? styles.progressActive : ''}`}
                            style={{ color: active ? '#FFFFFF' : done ? 'var(--color-primary)' : 'var(--text-tertiary)' }}
                          >
                            {done ? (
                              <StepIcon size={18} />
                            ) : (
                              <span className={`${styles.progressNum} tabular-nums`}>{idx + 1}</span>
                            )}
                          </div>
                          <span className={`${styles.progressLabel} ${done ? styles.progressLabelDone : ''}`}>
                            {step.label}
                          </span>
                          {idx < SHIPPING_FLOW_STEPS.length - 1 && (
                            <div
                              className={`${styles.progressLine} ${idx < stepIdx ? styles.progressLineDone : ''}`}
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                <div className={styles.articulos}>
                  <strong className={styles.articulosTitle} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Package size={15} color="var(--color-primary)" /> Artículos
                  </strong>
                  <ul className={styles.articulosList}>
                    {p.productos_json?.map((item, i) => (
                      <li key={i} className={styles.articuloItem}>
                        <span>
                          {item.nombre}
                          {item.tamano ? ` (${item.tamano})` : ''}
                        </span>
                        <span className={`${styles.articuloQty} tabular-nums`}>
                          ×{item.qty || item.cantidad || 1}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isDelivered && (
                  <div className={styles.reviewSection}>
                    {expandedReview === p.id ? (
                      <ReviewForm onSuccess={() => setExpandedReview(null)} />
                    ) : (
                      <LrrButton
                        variant="secondary"
                        size="sm"
                        fullWidth
                        leftIcon={<Star size={15} />}
                        onClick={() => setExpandedReview(p.id)}
                      >
                        Dejar una reseña
                      </LrrButton>
                    )}
                  </div>
                )}
              </LrrCard>
            )
          })}
        </div>

        <LrrCard className={styles.generalReview} padding="28px">
          <h2 className={styles.generalTitle}>¿Ya compraste con nosotros?</h2>
          <p className={styles.generalSubtitle}>Comparte tu experiencia y ayuda a otros clientes</p>
          <ReviewForm />
        </LrrCard>
      </div>
    </div>
  )
}
