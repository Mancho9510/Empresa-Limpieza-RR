'use client'

import { ShoppingBag, X } from 'lucide-react'
import CheckoutForm from './CheckoutForm'
import styles from './Checkout.module.css'

interface CheckoutProps {
  isOpen: boolean
  onClose: () => void
}

export default function Checkout({ isOpen, onClose }: CheckoutProps) {
  if (!isOpen) return null

  return (
    <>
      <div className={styles.overlay} onClick={onClose} />
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label="Finalizar compra">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingBag size={20} color="var(--color-primary)" />
            Finalizar Compra
          </h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Cerrar checkout"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.panelBody}>
          <CheckoutForm layout="drawer" onSuccess={onClose} />
        </div>
      </div>
    </>
  )
}
