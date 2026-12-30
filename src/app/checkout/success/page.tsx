'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import confetti from 'canvas-confetti'
import {
  CheckCircle2,
  MapPin,
  CreditCard,
  Package,
  Star,
  ArrowLeft,
  Mail,
  Tag,
  Info,
  PackageSearch,
} from 'lucide-react'
import styles from './success.module.css'
import { postResena } from '@/lib/store/api-client'
import {
  LrrAlert,
  LrrButton,
  LrrCard,
  LrrLinkButton,
  LrrBadge,
  LrrModal,
  LrrTextArea,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import {
  PAYMENT_ACCOUNT,
  PUBLIC_SUPPORT_EMAIL,
  WA_ENABLED,
  WA_NUMBER,
  buildWhatsAppUrl,
} from '@/lib/config/brand'
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/orders'
import { fmtCOP } from '@/lib/utils/format'

interface OrderItem {
  id: string
  nombre: string
  tamano?: string
  precio: number
  qty: number
}

interface OrderData {
  id: number
  nombre: string
  telefono: string
  correo?: string
  ciudad: string
  barrio: string
  direccion: string
  casa?: string
  pago: string
  zona_envio?: string
  items: OrderItem[]
  subtotal: number
  discount: number
  total: number
  coupon?: string | null
}

export default function CheckoutSuccessPage() {
  const router = useRouter()
  const [order, setOrder] = useState<OrderData | null>(null)
  const [waLink, setWaLink] = useState('')

  const [showReview, setShowReview] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const [nextAction, setNextAction] = useState<(() => void) | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    let cancelled = false

    Promise.resolve().then(() => {
      if (cancelled) return
      try {
        const raw = sessionStorage.getItem('lrr_last_order')
        if (raw) {
          const data: OrderData = JSON.parse(raw)
          setOrder(data)

          if (WA_ENABLED) {
            const orderId = `LRR-${String(data.id || '?').padStart(5, '0')}`
            const pago = PAYMENT_METHOD_LABELS[data.pago] || data.pago
            let msg = `¡Hola Limpieza RR! Acabo de confirmar mi pedido *${orderId}*\n\n`
            msg += `*Nombre:* ${data.nombre}\n`
            msg += `*Teléfono:* ${data.telefono}\n`
            msg += `*Dirección:* ${data.direccion}${data.casa ? `, ${data.casa}` : ''}, ${data.barrio} (${data.ciudad})\n`
            if (data.zona_envio) msg += `*Zona:* ${data.zona_envio}\n`
            msg += `*Método de pago:* ${pago}\n\n`
            msg += `*Productos:*\n`
            data.items?.forEach((item) => {
              msg += `• ${item.nombre}${item.tamano ? ` ${item.tamano}` : ''} ×${item.qty} = ${fmtCOP(item.precio * item.qty)}\n`
            })
            msg += `\n*Total:* ${fmtCOP(data.total)} + envío\n`
            if (data.pago !== 'CONTRA_ENTREGA') {
              msg += `\n_Adjunto el comprobante de pago._`
            }
            setWaLink(buildWhatsAppUrl(WA_NUMBER, msg))
          }
        }
      } catch {
        // ignore
      }
    })

    confetti({
      particleCount: 110,
      spread: 80,
      origin: { y: 0.55 },
      colors: ['#0D9488', '#14B8A6', '#06D6A0', '#ffffff', '#fbbf24'],
    })

    return () => {
      cancelled = true
    }
  }, [])

  const orderId = order ? `LRR-${String(order.id).padStart(5, '0')}` : '...'

  return (
    <div className={styles.page}>
      <LrrCard className={styles.card} padding="0">
        <div
          style={{
            width: '64px',
            height: '64px',
            margin: '0 auto 14px',
            borderRadius: '18px',
            background: 'var(--badge-success-bg)',
            border: '1px solid var(--badge-success-border)',
            color: 'var(--badge-success-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CheckCircle2 size={32} />
        </div>

        <h1 className={styles.title}>¡Pedido Confirmado!</h1>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
          <LrrBadge variant="primary">{orderId}</LrrBadge>
        </div>

        <p className={styles.desc}>
          Tu orden fue registrada exitosamente.
          {order?.correo && (
            <>
              <br />
              <span className={styles.emailNote} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                <Mail size={14} /> Te enviamos un correo a <strong>{order.correo}</strong>
              </span>
            </>
          )}
        </p>

        {order && (
          <div className={styles.summary}>
            <div className={styles.summaryBlock}>
              <p className={styles.summaryLabel} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={14} color="var(--color-primary)" /> Entrega
              </p>
              <p className={styles.summaryText}>
                {order.direccion}
                {order.casa ? `, ${order.casa}` : ''}
              </p>
              <p className={styles.summaryText}>
                {order.barrio} — {order.ciudad}
              </p>
              {order.zona_envio && <p className={styles.summaryText}>{order.zona_envio}</p>}
            </div>

            <div className={styles.summaryBlock}>
              <p className={styles.summaryLabel} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <CreditCard size={14} color="var(--color-primary)" /> Pago
              </p>
              <p className={styles.summaryText}>{PAYMENT_METHOD_LABELS[order.pago] || order.pago}</p>
              {order.pago !== 'CONTRA_ENTREGA' && (
                <p className={styles.payNote}>
                  Nequi / Daviplata / Bre-B: <strong>{PAYMENT_ACCOUNT}</strong>
                </p>
              )}
            </div>

            <div className={styles.itemsList}>
              <p className={styles.summaryLabel} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Package size={14} color="var(--color-primary)" /> Productos
              </p>
              {order.items?.map((item, i) => (
                <div key={i} className={styles.item}>
                  <span>
                    {item.nombre}
                    {item.tamano ? ` (${item.tamano})` : ''} ×{item.qty}
                  </span>
                  <span className="tabular-nums">{fmtCOP(Number(item.precio) * Number(item.qty))}</span>
                </div>
              ))}
              {order.discount > 0 && (
                <div className={`${styles.item} ${styles.discount}`}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Tag size={13} /> Descuento {order.coupon ? `(${order.coupon})` : ''}
                  </span>
                  <span className="tabular-nums">-{fmtCOP(order.discount)}</span>
                </div>
              )}
              <div className={`${styles.item} ${styles.total}`}>
                <span>Total</span>
                <span className="tabular-nums">{fmtCOP(order.total)}</span>
              </div>
              <p className={styles.shippingNote}>+ Costo de envío a convenir por WhatsApp</p>
            </div>
          </div>
        )}

        <div className={styles.actions}>
          {WA_ENABLED && waLink ? (
            <LrrLinkButton
              href={waLink}
              external
              variant="whatsapp"
              size="lg"
              leftIcon={<WhatsAppIcon size={18} />}
              onClick={() => setShowReview(true)}
            >
              Confirmar por WhatsApp
            </LrrLinkButton>
          ) : (
            <>
              <LrrAlert variant="info" icon={<Info size={16} />} style={{ width: '100%' }}>
                Tu pedido quedó guardado correctamente. Mientras migramos nuestra línea de WhatsApp, envía tu comprobante o dudas a{' '}
                <strong>{PUBLIC_SUPPORT_EMAIL}</strong>.
              </LrrAlert>
              <LrrLinkButton
                href={`mailto:${PUBLIC_SUPPORT_EMAIL}?subject=${encodeURIComponent(`Comprobante pedido ${orderId}`)}`}
                size="lg"
                leftIcon={<Mail size={18} />}
                onClick={() => setShowReview(true)}
              >
                Enviar comprobante por correo
              </LrrLinkButton>
              <LrrLinkButton
                href="/pedidos"
                variant="secondary"
                leftIcon={<PackageSearch size={16} />}
              >
                Rastrear mi pedido
              </LrrLinkButton>
            </>
          )}
          <LrrButton
            variant="ghost"
            leftIcon={<ArrowLeft size={16} />}
            onClick={() => {
              setNextAction(() => () => router.push('/'))
              setShowReview(true)
            }}
          >
            Volver a la tienda
          </LrrButton>
        </div>
      </LrrCard>

      <LrrModal
        isOpen={showReview}
        onClose={() => {
          setShowReview(false)
          if (nextAction) nextAction()
        }}
        title="¿Cómo calificarías tu experiencia?"
        subtitle="Tu opinión nos ayuda a mejorar cada día."
        icon={<Star size={18} />}
        maxWidth="420px"
        footer={
          <>
            <LrrButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowReview(false)
                if (nextAction) nextAction()
              }}
            >
              Saltar
            </LrrButton>
            <LrrButton
              size="sm"
              loading={isSubmittingReview}
              onClick={async () => {
                setIsSubmittingReview(true)
                try {
                  await postResena({
                    telefono: order?.telefono,
                    estrellas: rating,
                    comentario: comment,
                  })
                  toast('¡Gracias por tu reseña!', 'success')
                } catch {
                  toast('Hubo un error al enviar.', 'error')
                }
                setIsSubmittingReview(false)
                setShowReview(false)
                if (nextAction) nextAction()
              }}
            >
              Enviar Reseña
            </LrrButton>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`${star} estrellas`}
                style={{
                  cursor: 'pointer',
                  background: 'transparent',
                  border: 'none',
                  padding: '4px',
                  transition: 'transform 0.15s ease',
                  transform: rating >= star ? 'scale(1.08)' : 'scale(1)',
                }}
              >
                <Star
                  size={32}
                  fill={rating >= star ? 'var(--color-amber)' : 'transparent'}
                  color={rating >= star ? 'var(--color-amber)' : 'var(--border-strong)'}
                />
              </button>
            ))}
          </div>

          <LrrTextArea
            containerStyle={{ width: '100%' }}
            placeholder="Opcional: Cuéntanos qué te pareció..."
            value={comment}
            onChange={setComment}
            rows={4}
          />
        </div>
      </LrrModal>
    </div>
  )
}
