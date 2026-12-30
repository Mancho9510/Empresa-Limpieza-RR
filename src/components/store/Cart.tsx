'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Image from 'next/image'
import {
  ShoppingCart,
  Trash2,
  Tag,
  ArrowRight,
  Plus,
  Minus,
  X,
  Package,
  Truck,
  Sparkles,
} from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import { LrrButton, LrrLinkButton, LrrEmptyState, WhatsAppIcon, useToast } from '@/components/ui'
import { WA_ENABLED } from '@/lib/config/brand'
import {
  fetchProductos,
  validarCupon,
  type ProductoAPI,
} from '@/lib/store/api-client'
import { buildCartWhatsAppUrl } from '@/lib/config/brand'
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
    freeShippingRemaining,
    freeShippingProgress,
    hasFreeShipping,
    addItem,
    updateQty,
    removeItem,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart()
  const { toast } = useToast()
  const [couponCode, setCouponCode] = useState('')
  const [applying, setApplying] = useState(false)
  const [catalog, setCatalog] = useState<ProductoAPI[]>([])
  const loadedCatalogRef = useRef(false)

  useEffect(() => {
    if (!isOpen || loadedCatalogRef.current) return
    loadedCatalogRef.current = true
    let cancelled = false
    fetchProductos()
      .then((res) => {
        if (!cancelled && res.ok && Array.isArray(res.data)) {
          setCatalog(res.data)
        }
      })
      .catch(() => {
        loadedCatalogRef.current = false
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  const crossSellProducts = useMemo(() => {
    if (catalog.length === 0 || items.length === 0) return []
    const inCartIds = new Set(items.map((i) => i.id))
    const candidates = catalog.filter(
      (p) =>
        !inCartIds.has(p.id) &&
        (p.stock === null || p.stock === undefined || p.stock > 0)
    )

    return candidates
      .sort((a, b) => {
        if (!hasFreeShipping && freeShippingRemaining > 0) {
          const diffA = Math.abs(a.precio - freeShippingRemaining)
          const diffB = Math.abs(b.precio - freeShippingRemaining)
          if (a.destacado !== b.destacado) return a.destacado ? -1 : 1
          return diffA - diffB
        }
        if (a.destacado !== b.destacado) return a.destacado ? -1 : 1
        return a.precio - b.precio
      })
      .slice(0, 4)
  }, [catalog, items, hasFreeShipping, freeShippingRemaining])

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

  const handleCrossSellAdd = (p: ProductoAPI) => {
    addItem({
      id: p.id,
      nombre: p.nombre,
      tamano: p.tamano,
      precio: p.precio,
      emoji: p.emoji,
      imagen: p.imagen,
    })
    toast(`${p.nombre} agregado al carrito`, 'success')
  }

  if (!isOpen) return null

  const whatsappOrderUrl = buildCartWhatsAppUrl(items, {
    subtotal,
    discount,
    total,
    couponCode: coupon?.code,
  })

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
            {/* Free shipping progress bar */}
            <div
              className={`${styles.shippingProgress} ${
                hasFreeShipping ? styles.shippingProgressUnlocked : ''
              }`}
            >
              <div className={styles.shippingMsg}>
                <Truck size={15} />
                {hasFreeShipping ? (
                  <span>
                    ¡Tienes <strong>envío GRATIS</strong> en Bogotá!
                  </span>
                ) : (
                  <span>
                    Te faltan <strong className="tabular-nums">{fmtCOP(freeShippingRemaining)}</strong> para{' '}
                    <strong>envío gratis</strong>
                  </span>
                )}
              </div>
              <div className={styles.shippingTrack}>
                <div
                  className={styles.shippingFill}
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            <div className={styles.items}>
              {items.map((item) => (
                <div key={item.id} className={styles.item}>
                  <div className={styles.itemInfo}>
                    <div className={styles.itemThumb}>
                      {item.imagen ? (
                        <Image
                          src={item.imagen}
                          alt={item.nombre}
                          fill
                          style={{ objectFit: 'contain', padding: '4px' }}
                          sizes="48px"
                        />
                      ) : (
                        <Package size={20} color="var(--color-primary)" />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p className={styles.itemName}>{item.nombre}</p>
                      {item.tamano && <p className={styles.itemSize}>{item.tamano}</p>}
                      <p className={`${styles.itemPrice} tabular-nums`}>
                        {fmtCOP(item.precio)}
                      </p>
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

              {/* Cross-sell suggestions */}
              {crossSellProducts.length > 0 && (
                <div className={styles.crossSellSection}>
                  <p className={styles.crossSellTitle}>
                    <Sparkles size={13} color="var(--color-primary)" />
                    Complementa tu pedido
                  </p>
                  <div className={styles.crossSellList}>
                    {crossSellProducts.map((p) => (
                      <div key={p.id} className={styles.crossSellCard}>
                        <div className={styles.crossSellImg}>
                          {p.imagen ? (
                            <Image
                              src={p.imagen}
                              alt={p.nombre}
                              fill
                              style={{ objectFit: 'contain', padding: '3px' }}
                              sizes="44px"
                            />
                          ) : (
                            <Package size={18} color="var(--color-primary)" />
                          )}
                        </div>
                        <div className={styles.crossSellMeta}>
                          <span className={styles.crossSellName}>{p.nombre}</span>
                          <span className={`${styles.crossSellPrice} tabular-nums`}>
                            {fmtCOP(p.precio)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={styles.crossSellAdd}
                          aria-label={`Agregar ${p.nombre}`}
                          onClick={() => handleCrossSellAdd(p)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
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
              <div className={styles.totalRow}>
                <span>Envío</span>
                {hasFreeShipping ? (
                  <span className={styles.freeShipBadge}>¡GRATIS!</span>
                ) : (
                  <span>A convenir</span>
                )}
              </div>
              <div className={`${styles.totalRow} ${styles.totalFinal}`}>
                <span>Total</span>
                <span className="tabular-nums">{fmtCOP(total)} COP</span>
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
              {WA_ENABLED && whatsappOrderUrl && (
                <LrrLinkButton
                  href={whatsappOrderUrl}
                  external
                  variant="whatsapp"
                  size="sm"
                  fullWidth
                  leftIcon={<WhatsAppIcon size={16} />}
                  id="cart-whatsapp-order"
                >
                  Pedir este carrito por WhatsApp
                </LrrLinkButton>
              )}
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
