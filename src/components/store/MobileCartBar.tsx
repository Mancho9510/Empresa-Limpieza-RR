'use client'

import { ShoppingCart, ArrowRight, Truck } from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import { fmtCOP } from '@/lib/utils/format'
import styles from './MobileCartBar.module.css'

interface MobileCartBarProps {
  onOpenCart: () => void
  hidden?: boolean
}

export default function MobileCartBar({ onOpenCart, hidden = false }: MobileCartBarProps) {
  const {
    totalItems,
    total,
    freeShippingRemaining,
    freeShippingProgress,
    hasFreeShipping,
  } = useCart()

  if (totalItems === 0 || hidden) return null

  return (
    <div className={styles.bar} role="region" aria-label="Resumen de carrito">
      <div className={styles.progressTrack}>
        <div
          className={`${styles.progressFill} ${hasFreeShipping ? styles.progressFillDone : ''}`}
          style={{ width: `${freeShippingProgress}%` }}
        />
      </div>

      <div className={styles.inner}>
        <div className={styles.left}>
          <div className={styles.iconWrap}>
            <ShoppingCart size={18} />
            <span className={`${styles.badge} tabular-nums`}>{totalItems}</span>
          </div>

          <div className={styles.meta}>
            <span className={`${styles.total} tabular-nums`}>{fmtCOP(total)} COP</span>
            <span className={`${styles.shipHint} ${hasFreeShipping ? styles.shipHintDone : ''}`}>
              <Truck size={11} />
              {hasFreeShipping
                ? '¡Envío GRATIS desbloqueado!'
                : `Faltan ${fmtCOP(freeShippingRemaining)} para envío gratis`}
            </span>
          </div>
        </div>

        <button
          type="button"
          className={styles.ctaBtn}
          onClick={onOpenCart}
          id="mobile-cart-bar-cta"
        >
          <span>Ver carrito</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  )
}
