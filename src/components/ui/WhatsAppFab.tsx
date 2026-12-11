'use client'

import { useState, useEffect, useRef } from 'react'
import { MessageCircle, PackageSearch, ShoppingBag, X } from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import {
  WA_NUMBER,
  buildCartWhatsAppUrl,
  buildWhatsAppUrl,
} from '@/lib/config/brand'
import { fmtCOP } from '@/lib/utils/format'
import WhatsAppIcon from './WhatsAppIcon'
import styles from './WhatsAppFab.module.css'

interface WhatsAppFabProps {
  elevated?: boolean
}

export default function WhatsAppFab({ elevated = false }: WhatsAppFabProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const { items, subtotal, discount, total, coupon } = useCart()

  useEffect(() => {
    if (!open) return

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleKey)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  if (!WA_NUMBER) return null

  return (
    <div
      ref={containerRef}
      className={`${styles.root} ${elevated ? styles.elevated : ''}`}
    >
      {open && (
        <div className={styles.menu} role="menu" aria-label="Opciones de WhatsApp">
          <div className={styles.menuHeader}>
            <span className={styles.menuTitle}>Atención por WhatsApp</span>
            <button
              type="button"
              className={styles.menuClose}
              onClick={() => setOpen(false)}
              aria-label="Cerrar menú WhatsApp"
            >
              <X size={14} />
            </button>
          </div>

          <a
            href={buildWhatsAppUrl(
              WA_NUMBER,
              'Hola Limpieza RR 👋, necesito asesoría sobre sus productos.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <span className={styles.menuItemIcon}>
              <MessageCircle size={16} />
            </span>
            <div>
              <strong>Asesoría / Dudas</strong>
              <span>Pregunta por usos y aromas</span>
            </div>
          </a>

          <a
            href={buildWhatsAppUrl(
              WA_NUMBER,
              'Hola Limpieza RR 👋, quisiera consultar el estado de mi pedido.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <span className={styles.menuItemIcon}>
              <PackageSearch size={16} />
            </span>
            <div>
              <strong>Consultar mi pedido</strong>
              <span>Seguimiento y despacho</span>
            </div>
          </a>

          {items.length > 0 && (
            <a
              href={buildCartWhatsAppUrl(items, {
                subtotal,
                discount,
                total,
                couponCode: coupon?.code,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.menuItem} ${styles.menuItemCart}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <span className={styles.menuItemIcon}>
                <ShoppingBag size={16} />
              </span>
              <div>
                <strong>Enviar mi carrito ({fmtCOP(total)})</strong>
                <span>Finalizar directo en chat</span>
              </div>
            </a>
          )}
        </div>
      )}

      <button
        type="button"
        className={styles.fab}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Abrir opciones de WhatsApp"
        id="whatsapp-fab"
        title="Escríbenos por WhatsApp"
      >
        <WhatsAppIcon size={20} />
        <span className={styles.fabLabel}>WhatsApp</span>
      </button>
    </div>
  )
}
