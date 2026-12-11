'use client'

import { Truck, CheckCircle2, Sparkles } from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import { getFreeShippingProgress } from '@/lib/config/brand'
import { fmtCOP } from '@/lib/utils/format'
import styles from './FreeShippingBar.module.css'

interface FreeShippingBarProps {
  compact?: boolean
}

export default function FreeShippingBar({ compact = false }: FreeShippingBarProps) {
  const { totalItems, subtotal } = useCart()
  const { threshold, remaining, qualified, pct } = getFreeShippingProgress(subtotal)

  const isEmpty = totalItems === 0

  return (
    <div
      className={`${styles.banner} ${compact ? styles.compact : ''} ${
        qualified ? styles.unlocked : ''
      }`}
      role="status"
      aria-live="polite"
    >
      <div className={styles.topRow}>
        <span className={styles.iconWrap}>
          {qualified ? (
            <CheckCircle2 size={compact ? 15 : 17} />
          ) : (
            <Truck size={compact ? 15 : 17} />
          )}
        </span>

        <p className={styles.text}>
          {isEmpty ? (
            <>
              Envío <strong>GRATIS</strong> en Bogotá por compras desde{' '}
              <strong className="tabular-nums">{fmtCOP(threshold)}</strong>
            </>
          ) : qualified ? (
            <>
              <Sparkles size={13} className={styles.inlineSpark} /> ¡Felicidades! Tu pedido ya
              tiene <strong>Envío GRATIS</strong>
            </>
          ) : (
            <>
              Te faltan <strong className="tabular-nums">{fmtCOP(remaining)}</strong> para obtener{' '}
              <strong>Envío GRATIS</strong>
            </>
          )}
        </p>

        {!isEmpty && (
          <span className={`${styles.pctBadge} tabular-nums`}>
            {qualified ? '100%' : `${pct}%`}
          </span>
        )}
      </div>

      {!isEmpty && (
        <div className={styles.track} aria-hidden="true">
          <div className={styles.fill} style={{ width: `${qualified ? 100 : pct}%` }} />
        </div>
      )}
    </div>
  )
}
