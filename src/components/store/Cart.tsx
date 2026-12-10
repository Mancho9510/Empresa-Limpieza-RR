'use client'

import { useState } from 'react'
import {
  ShoppingCart,
  Trash2,
  Tag,
  ArrowRight,
  Plus,
  Minus,
  X,
  Package,
} from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import { LrrButton, LrrEmptyState, useToast } from '@/components/ui'
import { validarCupon } from '@/lib/store/api-client'
import { fmtCOP } from '@/lib/utils/format'
import styles from './Cart.module.css'

interface CartProps {
  isOpen: boolean
  onClose: () => void
  onCheckout: () => void
}

export default function Cart({ isOpen, onClose, onCheckout }: CartProps) {
  const {
    items,
    coupon,
    totalItems,
    subtotal,
    discount,
    total,
    updateQty,
    removeItem,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart()
  const { toast } = useToast()
  const [couponCode, setCouponCode] = useState('')
  const [applying, setApplying] = useState(false)

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return
    setApplying(true)
    try {
      const res = await validarCupon(couponCode.trim())
      if (res.ok && res.cupon) {
        applyCoupon(res.cupon)
        toast(`Cupón aplicado: ${res.cupon.label}`, 'success')
        setCouponCode('')
      } else {
        toast(res.error || 'Cupón no válido', 'error')
      }
    } catch {
      toast('Error al validar cupón', 'error')
    }
    setApplying(false)
  }

  if (!isOpen) return null

  return (
    <>
      <div className={styles.overlay} onClick={onClose} />
      <aside className={styles.sidebar} id="cart-sidebar" aria-label="Carrito de compras">
        <div className={styles.header}>
          <h2 className={styles.title} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingCart size={20} color="var(--color-primary)" />
            Tu Carrito
          </h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Cerrar carrito"
          >
            <X size={18} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <LrrEmptyState
              icon={<ShoppingCart size={28} />}
              title="Tu carrito está vacío"
              description="Explora nuestro catálogo y agrega tus productos favoritos."
              action={
                <LrrButton onClick={onClose}>Ver productos</LrrButton>
              }
            />
          </div>
        ) : (
          <>
            <div className={styles.items}>
              {items.map((item) => (
                <div key={item.id} className={styles.item}>
                  <div className={styles.itemInfo}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-default)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-primary)',
                        flexShrink: 0,
                      }}
                    >
                      <Package size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p className={styles.itemName}>{item.nombre}</p>
                      {item.tamano && <p className={styles.itemSize}>{item.tamano}</p>}
                      <p className={`${styles.itemPrice} tabular-nums`}>{fmtCOP(item.precio)}</p>
                    </div>
                  </div>
                  <div className={styles.itemActions}>
                    <div className={styles.qtyControls}>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateQty(item.id, item.qty - 1)}
                        aria-label="Quitar uno"
                      >
                        <Minus size={14} />
                      </button>
                      <span className={`${styles.qtyValue} tabular-nums`}>{item.qty}</span>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateQty(item.id, item.qty + 1)}
                        aria-label="Agregar uno"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => removeItem(item.id)}
                      aria-label="Eliminar producto"
                      style={{ color: 'var(--color-error)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.couponSection}>
              {coupon ? (
                <div className={styles.couponApplied}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Tag size={14} /> {coupon.label}
                  </span>
                  <button
                    type="button"
                    className={styles.removeCoupon}
                    onClick={removeCoupon}
                    aria-label="Quitar cupón"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <div className={styles.couponInput}>
                  <input
                    type="text"
                    placeholder="Código de cupón"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                    id="coupon-input"
                  />
                  <LrrButton
                    variant="secondary"
                    size="sm"
                    loading={applying}
                    onClick={handleApplyCoupon}
                    id="apply-coupon"
                  >
                    Aplicar
                  </LrrButton>
                </div>
              )}
            </div>

            <div className={styles.totals}>
              <div className={styles.totalRow}>
                <span>Subtotal ({totalItems} items)</span>
                <span className="tabular-nums">{fmtCOP(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className={`${styles.totalRow} ${styles.discount}`}>
                  <span>Descuento</span>
                  <span className="tabular-nums">-{fmtCOP(discount)}</span>
                </div>
              )}
              <div className={`${styles.totalRow} ${styles.totalFinal}`}>
                <span>Total</span>
                <span className="tabular-nums">{fmtCOP(total)}</span>
              </div>
            </div>

            <div className={styles.footerActions}>
              <LrrButton
                size="lg"
                fullWidth
                rightIcon={<ArrowRight size={17} />}
                onClick={onCheckout}
                id="go-to-checkout"
              >
                Finalizar compra
              </LrrButton>
              <LrrButton variant="ghost" size="sm" fullWidth onClick={clearCart}>
                Vaciar carrito
              </LrrButton>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
