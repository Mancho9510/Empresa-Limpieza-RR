'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import {
  Sparkles,
  ShoppingBag,
  Star,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Package,
} from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import {
  LrrButton,
  LrrLinkButton,
  LrrIconButton,
  LrrCard,
  LrrBadge,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import { WA_ENABLED, WA_NUMBER, buildWhatsAppUrl } from '@/lib/config/brand'
import { fmtCOP } from '@/lib/utils/format'
import type { ProductoAPI } from '@/lib/store/api-client'
import styles from './Hero.module.css'

interface HeroProps {
  productos?: ProductoAPI[]
  avgRating?: number | null
  reviewCount?: number
}

export default function Hero({ productos = [], avgRating = null, reviewCount }: HeroProps) {
  const inStockProducts = productos.filter(
    (p) => p.stock === null || p.stock === undefined || p.stock > 0
  )
  const pool = inStockProducts.length > 0 ? inStockProducts : productos
  const withImage = pool.filter((p) => p.imagen)
  const withoutImage = pool.filter((p) => !p.imagen)
  const carouselProducts = [...withImage, ...withoutImage].slice(0, 8)
  const { items, addItem, updateQty } = useCart()
  const { toast } = useToast()
  const [current, setCurrent] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const getQty = (id: string) => items.find((i) => i.id === id)?.qty || 0

  const handleAdd = (p: ProductoAPI) => {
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

  const next = useCallback(() => {
    setCurrent((c) => (c === carouselProducts.length - 1 ? 0 : c + 1))
  }, [carouselProducts.length])

  const prev = useCallback(() => {
    setCurrent((c) => (c === 0 ? carouselProducts.length - 1 : c - 1))
  }, [carouselProducts.length])

  useEffect(() => {
    if (isPaused || carouselProducts.length <= 1) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    const timer = setInterval(next, 3800)
    return () => clearInterval(timer)
  }, [isPaused, carouselProducts.length, next])

  const displayRating =
    typeof avgRating === 'number' && Number.isFinite(avgRating) && avgRating > 0
      ? avgRating.toFixed(1)
      : '4.9'
  const ratingLabel =
    typeof reviewCount === 'number' && reviewCount > 0
      ? `Calificación (${reviewCount})`
      : 'Calificación'

  return (
    <section className={styles.hero} id="hero">
      <div className={`container ${styles.inner}`}>
        <div className={styles.content}>
          <div className={styles.badgeWrap}>
            <LrrBadge variant="primary" icon={<Sparkles size={13} />}>
              Fórmulas Concentradas Premium
            </LrrBadge>
          </div>

          <h1 className={styles.title}>
            Limpieza que <span className="gradient-text">transforma</span> tu hogar
          </h1>

          <p className={styles.subtitle}>
            Descubre nuestra línea premium de productos de limpieza.
            Fórmulas potentes, aromas irresistibles y resultados garantizados desde la primera aplicación.
          </p>

          <div className={styles.ctas}>
            <LrrLinkButton href="#productos" size="lg" leftIcon={<ShoppingBag size={18} />}>
              Ver Productos
            </LrrLinkButton>
            {WA_ENABLED ? (
              <LrrLinkButton
                href={buildWhatsAppUrl(WA_NUMBER)}
                external
                variant="secondary"
                size="lg"
                leftIcon={<WhatsAppIcon size={18} />}
              >
                WhatsApp
              </LrrLinkButton>
            ) : (
              <LrrLinkButton
                href="/pedidos"
                variant="secondary"
                size="lg"
                leftIcon={<Package size={18} />}
              >
                Rastrear Pedido
              </LrrLinkButton>
            )}
          </div>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={`${styles.statNum} tabular-nums`}>500+</span>
              <span className={styles.statLabel}>Clientes felices</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={`${styles.statNum} tabular-nums`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                {displayRating} <Star size={18} fill="var(--color-amber)" color="var(--color-amber)" />
              </span>
              <span className={styles.statLabel}>{ratingLabel}</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={styles.statNum} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={20} color="var(--color-primary)" />
              </span>
              <span className={styles.statLabel}>Envíos en Bogotá</span>
            </div>
          </div>
        </div>

        <div className={styles.visual}>
          <div className={styles.glowOrb} />

          {carouselProducts.length > 0 ? (
            <div
              className={styles.heroCarousel}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              <div className={styles.heroSlides}>
                {carouselProducts.map((p, i) => {
                  const qty = getQty(p.id)
                  const isActive = i === current
                  return (
                    <div
                      key={p.id}
                      className={`${styles.heroSlide} ${isActive ? styles.heroSlideActive : ''}`}
                      aria-hidden={!isActive}
                    >
                      <div className={styles.heroCard}>
                        {p.destacado && (
                          <span className={styles.heroBadge} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Star size={11} fill="currentColor" /> Destacado
                          </span>
                        )}
                        <div className={styles.heroImgWrap} style={{ position: 'relative' }}>
                          {p.imagen ? (
                            <Image
                              src={p.imagen}
                              alt={p.nombre}
                              fill
                              style={{ objectFit: 'contain', padding: '12px' }}
                              sizes="(max-width: 768px) 90vw, 420px"
                              priority={i === 0}
                            />
                          ) : (
                            <Package size={64} color="var(--color-primary)" />
                          )}
                        </div>
                        <div className={styles.heroCardInfo}>
                          <p className={styles.heroCardName}>{p.nombre}</p>
                          {p.tamano && <span className={styles.heroCardSize}>{p.tamano}</span>}
                          <div className={styles.heroCardFooter}>
                            <span className={`${styles.heroCardPrice} tabular-nums`}>{fmtCOP(p.precio)}</span>
                            {qty > 0 ? (
                              <div className={styles.heroQtyControls} onClick={(e) => e.stopPropagation()}>
                                <LrrIconButton
                                  variant="secondary"
                                  size="sm"
                                  label="Quitar uno"
                                  onClick={() => updateQty(p.id, qty - 1)}
                                >
                                  <Minus size={14} />
                                </LrrIconButton>
                                <span className={`${styles.heroQtyVal} tabular-nums`}>{qty}</span>
                                <LrrIconButton
                                  variant="secondary"
                                  size="sm"
                                  label="Agregar uno"
                                  onClick={() => updateQty(p.id, qty + 1)}
                                >
                                  <Plus size={14} />
                                </LrrIconButton>
                              </div>
                            ) : (
                              <LrrButton
                                size="sm"
                                leftIcon={<Plus size={14} />}
                                onClick={() => handleAdd(p)}
                                id={`hero-add-${p.id}`}
                              >
                                Agregar
                              </LrrButton>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {carouselProducts.length > 1 && (
                <>
                  <button
                    type="button"
                    className={`${styles.heroNav} ${styles.heroNavPrev}`}
                    onClick={prev}
                    aria-label="Anterior"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.heroNav} ${styles.heroNavNext}`}
                    onClick={next}
                    aria-label="Siguiente"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}

              {carouselProducts.length > 1 && (
                <div className={styles.heroDots}>
                  {carouselProducts.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`${styles.heroDot} ${i === current ? styles.heroDotActive : ''}`}
                      onClick={() => setCurrent(i)}
                      aria-label={`Ir a slide ${i + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className={styles.emojiGrid}>
              <LrrCard padding="24px">
                <Sparkles size={42} color="var(--color-primary)" />
              </LrrCard>
              <LrrCard padding="24px">
                <Package size={42} color="var(--color-accent)" />
              </LrrCard>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
