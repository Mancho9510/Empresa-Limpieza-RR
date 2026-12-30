'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import Image from 'next/image'
import {
  ShoppingCart,
  Plus,
  Minus,
  Star,
  Package,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Search,
  Heart,
  Eye,
  Flame,
  Truck,
  Check,
} from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import { useFavorites } from '@/lib/store/favorites-store'
import {
  LrrButton,
  LrrLinkButton,
  LrrCard,
  LrrBadge,
  LrrModal,
  LrrSearchInput,
  LrrSelect,
  LrrEmptyState,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import { WA_ENABLED, buildProductWhatsAppUrl } from '@/lib/config/brand'
import { fmtCOP } from '@/lib/utils/format'
import type { ProductoAPI } from '@/lib/store/api-client'
import styles from './ProductGrid.module.css'

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'name_asc'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Destacados primero' },
  { value: 'price_asc', label: 'Precio: menor a mayor' },
  { value: 'price_desc', label: 'Precio: mayor a menor' },
  { value: 'name_asc', label: 'Nombre: A – Z' },
]

function getProductImages(p: ProductoAPI): string[] {
  return [p.imagen, p.imagen2, p.imagen3].filter(
    (u): u is string => Boolean(u && u.trim())
  )
}

function isProductOutOfStock(p: ProductoAPI): boolean {
  return p.stock !== null && p.stock !== undefined && p.stock <= 0
}

interface ProductGridProps {
  productos: ProductoAPI[]
}

export default function ProductGrid({ productos }: ProductGridProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todos')
  const [sortBy, setSortBy] = useState<SortOption>('featured')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [showAgotados, setShowAgotados] = useState(false)

  const [activeCardSlide, setActiveCardSlide] = useState<Record<string, number>>({})
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null)
  const [justAddedId, setJustAddedId] = useState<string | null>(null)

  const [selectedProduct, setSelectedProduct] = useState<ProductoAPI | null>(null)
  const [modalImgIndex, setModalImgIndex] = useState(0)
  const [modalQty, setModalQty] = useState(1)

  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const {
    items,
    totalItems,
    freeShippingThreshold,
    freeShippingRemaining,
    freeShippingProgress,
    hasFreeShipping,
    addItem,
    updateQty,
  } = useCart()
  const { isFavorite, toggleFavorite, count: favCount } = useFavorites()
  const { toast } = useToast()

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current)
    }
  }, [])

  const categories = useMemo(() => {
    const cats = new Set(productos.map((p) => p.categoria).filter(Boolean))
    return ['Todos', ...Array.from(cats).sort()]
  }, [productos])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = productos.filter((p) => {
      const matchSearch =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        (p.categoria || '').toLowerCase().includes(q) ||
        (p.tamano || '').toLowerCase().includes(q) ||
        (p.descripcion || '').toLowerCase().includes(q)
      const matchCat = category === 'Todos' || p.categoria === category
      const matchFav = !onlyFavorites || isFavorite(p.id)
      return matchSearch && matchCat && matchFav
    })

    return list.sort((a, b) => {
      const isOutA = isProductOutOfStock(a)
      const isOutB = isProductOutOfStock(b)

      if (isOutA && !isOutB) return 1
      if (!isOutA && isOutB) return -1

      if (sortBy === 'price_asc') {
        return Number(a.precio) - Number(b.precio)
      }
      if (sortBy === 'price_desc') {
        return Number(b.precio) - Number(a.precio)
      }
      if (sortBy === 'name_asc') {
        return a.nombre.localeCompare(b.nombre)
      }

      // 'featured'
      if (a.destacado !== b.destacado) return a.destacado ? -1 : 1
      const hasImgA = Boolean(a.imagen)
      const hasImgB = Boolean(b.imagen)
      if (hasImgA && !hasImgB) return -1
      if (!hasImgA && hasImgB) return 1
      return a.nombre.localeCompare(b.nombre)
    })
  }, [productos, search, category, onlyFavorites, sortBy, isFavorite])

  const getItemQty = (id: string) => items.find((i) => i.id === id)?.qty || 0

  const handleAdd = (p: ProductoAPI, qtyToAdd: number = 1) => {
    const currentQty = getItemQty(p.id)
    if (p.stock !== null && p.stock !== undefined && currentQty + qtyToAdd > p.stock) {
      toast(`Solo hay ${p.stock} unidades disponibles de ${p.nombre}`, 'warning')
      return false
    }

    addItem(
      {
        id: p.id,
        nombre: p.nombre,
        tamano: p.tamano,
        precio: p.precio,
        emoji: p.emoji,
        imagen: p.imagen,
      },
      qtyToAdd
    )

    setJustAddedId(p.id)
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current)
    addedTimerRef.current = setTimeout(() => {
      setJustAddedId(null)
    }, 650)

    toast(
      qtyToAdd > 1
        ? `${qtyToAdd}× ${p.nombre} agregados al carrito`
        : `${p.nombre} agregado al carrito`,
      'success'
    )
    return true
  }

  const handleIncrement = (p: ProductoAPI, currentQty: number) => {
    if (p.stock !== null && p.stock !== undefined && currentQty >= p.stock) {
      toast(`Stock máximo disponible: ${p.stock} unidades`, 'warning')
      return
    }
    updateQty(p.id, currentQty + 1)
  }

  const handleToggleFav = (p: ProductoAPI) => {
    const added = toggleFavorite(p.id)
    toast(
      added ? `${p.nombre} guardado en favoritos` : `${p.nombre} quitado de favoritos`,
      added ? 'success' : 'info'
    )
  }

  const openProductModal = (p: ProductoAPI) => {
    setSelectedProduct(p)
    setModalImgIndex(0)
    setModalQty(1)
  }

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return []
    return productos
      .filter((p) => p.id !== selectedProduct.id && !isProductOutOfStock(p))
      .sort((a, b) => {
        const sameCatA = a.categoria === selectedProduct.categoria ? 1 : 0
        const sameCatB = b.categoria === selectedProduct.categoria ? 1 : 0
        if (sameCatA !== sameCatB) return sameCatB - sameCatA
        if (a.destacado !== b.destacado) return a.destacado ? -1 : 1
        return a.nombre.localeCompare(b.nombre)
      })
      .slice(0, 3)
  }, [productos, selectedProduct])

  const renderProductCard = (p: ProductoAPI, i: number) => {
    const qty = getItemQty(p.id)
    const isOutOfStock = isProductOutOfStock(p)
    const isLowStock =
      !isOutOfStock && p.stock !== null && p.stock !== undefined && p.stock > 0 && p.stock <= 5
    const images = getProductImages(p)
    const manualIdx = activeCardSlide[p.id] ?? 0
    const displayIdx =
      hoveredCardId === p.id && images.length > 1 && manualIdx === 0 ? 1 : Math.min(manualIdx, Math.max(0, images.length - 1))
    const currentImage = images[displayIdx]
    const fav = isFavorite(p.id)
    const isJustAdded = justAddedId === p.id

    return (
      <LrrCard
        key={p.id}
        id={`producto-${p.id}`}
        interactive
        padding="0"
        className={`${styles.productCard} ${isOutOfStock ? styles.outOfStockCard : ''}`}
        style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}
        onClick={() => openProductModal(p)}
        onMouseEnter={() => setHoveredCardId(p.id)}
        onMouseLeave={() => setHoveredCardId((prev) => (prev === p.id ? null : prev))}
      >
        <div className={styles.cardMedia}>
          {/* Top-left badges */}
          <div className={styles.mediaBadges}>
            {p.destacado && !isOutOfStock && (
              <span className={styles.featured}>
                <Star size={11} fill="currentColor" /> Destacado
              </span>
            )}
            {isLowStock && (
              <span className={styles.lowStockBadge}>
                <Flame size={11} /> ¡Últimas {p.stock}!
              </span>
            )}
          </div>

          {/* Top-right favorite button */}
          <button
            type="button"
            className={`${styles.favBtn} ${fav ? styles.favBtnActive : ''}`}
            aria-label={fav ? `Quitar ${p.nombre} de favoritos` : `Guardar ${p.nombre} en favoritos`}
            title={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            onClick={(e) => {
              e.stopPropagation()
              handleToggleFav(p)
            }}
          >
            <Heart size={16} fill={fav ? 'currentColor' : 'none'} />
          </button>

          {isOutOfStock && <span className={styles.agotadoBadge}>Agotado</span>}

          {currentImage ? (
            <div className={styles.cardImageWrap}>
              <Image
                src={currentImage}
                alt={p.nombre}
                fill
                style={{ objectFit: 'contain', padding: '10px' }}
                className={`${styles.cardImage} ${isOutOfStock ? styles.outOfStockImage : ''}`}
                sizes="(max-width: 640px) 160px, 260px"
              />
            </div>
          ) : (
            <div className={styles.cardPlaceholder}>
              <Package size={52} color="var(--color-primary)" />
            </div>
          )}

          {/* Quick view pill */}
          <span className={styles.quickViewPill} aria-hidden="true">
            <Eye size={13} /> Vista rápida
          </span>

          {/* Photo dots when product has multiple images */}
          {images.length > 1 && (
            <div
              className={styles.photoDots}
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Ver foto ${idx + 1} de ${p.nombre}`}
                  className={`${styles.photoDot} ${displayIdx === idx ? styles.photoDotActive : ''}`}
                  onClick={() =>
                    setActiveCardSlide((prev) => ({ ...prev, [p.id]: idx }))
                  }
                />
              ))}
            </div>
          )}
        </div>

        <div className={styles.cardBody}>
          <div className={styles.cardMetaRow}>
            {p.categoria && <span className={styles.cardCat}>{p.categoria}</span>}
            {p.tamano && <span className={styles.cardSize}>{p.tamano}</span>}
          </div>

          <h3 className={styles.cardName}>{p.nombre}</h3>

          {p.descripcion && (
            <p className={styles.cardDesc}>{p.descripcion}</p>
          )}

          <div className={styles.cardFooter}>
            <div className={styles.priceGroup}>
              <span className={`${styles.cardPrice} tabular-nums`}>{fmtCOP(p.precio)}</span>
              <span className={styles.priceCurrency}>COP</span>
            </div>

            <div
              className={styles.cardActionsRow}
              onClick={(e) => {
                e.stopPropagation()
                if (isOutOfStock) e.preventDefault()
              }}
            >
              {isOutOfStock ? (
                <LrrButton variant="secondary" size="sm" disabled>
                  Agotado
                </LrrButton>
              ) : qty > 0 ? (
                <div className={styles.qtyPill}>
                  <button
                    type="button"
                    className={styles.qtyPillBtn}
                    onClick={() => updateQty(p.id, qty - 1)}
                    aria-label="Quitar uno"
                  >
                    <Minus size={13} />
                  </button>
                  <span className={`${styles.qtyPillVal} tabular-nums`}>{qty}</span>
                  <button
                    type="button"
                    className={styles.qtyPillBtn}
                    onClick={() => handleIncrement(p, qty)}
                    aria-label="Agregar uno"
                    disabled={p.stock !== null && p.stock !== undefined && qty >= p.stock}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              ) : (
                <LrrButton
                  size="sm"
                  className={isJustAdded ? styles.justAddedBtn : ''}
                  leftIcon={isJustAdded ? <Check size={14} /> : <Plus size={14} />}
                  onClick={() => handleAdd(p, 1)}
                  id={`add-${p.id}`}
                >
                  {isJustAdded ? 'Listo' : 'Agregar'}
                </LrrButton>
              )}

              {WA_ENABLED && (
                <a
                  href={buildProductWhatsAppUrl(p, qty > 0 ? qty : 1)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.waQuickBtn}
                  title={`Consultar ${p.nombre} por WhatsApp`}
                  aria-label={`Consultar ${p.nombre} por WhatsApp`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <WhatsAppIcon size={16} />
                </a>
              )}
            </div>
          </div>
        </div>
      </LrrCard>
    )
  }

  const availableProducts = filtered.filter((p) => !isProductOutOfStock(p))
  const exhaustedProducts = filtered.filter((p) => isProductOutOfStock(p))

  const modalImages = selectedProduct ? getProductImages(selectedProduct) : []
  const safeModalImgIdx =
    modalImages.length > 0 ? Math.min(modalImgIndex, modalImages.length - 1) : 0
  const modalOut = selectedProduct ? isProductOutOfStock(selectedProduct) : false
  const modalMaxStock =
    selectedProduct?.stock !== null && selectedProduct?.stock !== undefined
      ? selectedProduct.stock
      : null

  return (
    <section className={styles.section} id="productos">
      <div className="container">
        <h2 className="section-title">Nuestros Productos</h2>
        <p className="section-subtitle">Calidad premium que marca la diferencia en cada espacio</p>

        {/* Banner de envío gratis */}
        <div
          className={`${styles.shippingBanner} ${
            totalItems > 0 && hasFreeShipping ? styles.shippingBannerUnlocked : ''
          }`}
        >
          <div className={styles.shippingBannerTop}>
            <div className={styles.shippingBannerText}>
              <span className={styles.shippingIcon}>
                <Truck size={18} />
              </span>
              {totalItems === 0 ? (
                <span>
                  <strong>Envío GRATIS en Bogotá</strong> en compras desde{' '}
                  <strong className="tabular-nums">{fmtCOP(freeShippingThreshold)} COP</strong>
                </span>
              ) : hasFreeShipping ? (
                <span>
                  <strong>¡Genial!</strong> Ya desbloqueaste <strong>envío GRATIS</strong> en tu pedido
                </span>
              ) : (
                <span>
                  Te faltan <strong className="tabular-nums">{fmtCOP(freeShippingRemaining)} COP</strong>{' '}
                  para desbloquear <strong>envío GRATIS</strong>
                </span>
              )}
            </div>
            {totalItems > 0 && (
              <span className={`${styles.shippingPct} tabular-nums`}>
                {freeShippingProgress}%
              </span>
            )}
          </div>
          {totalItems > 0 && (
            <div className={styles.shippingBarTrack}>
              <div
                className={styles.shippingBarFill}
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* Filtros y ordenamiento */}
        <div className={styles.filters}>
          <div className={styles.filtersTop}>
            <LrrSearchInput
              id="product-search"
              value={search}
              onChange={setSearch}
              placeholder="Buscar productos, aromas o categorías..."
              style={{ flex: '1 1 280px', maxWidth: '460px' }}
            />

            <div className={styles.filtersControls}>
              <div className={styles.sortWrap}>
                <LrrSelect
                  id="product-sort"
                  compact
                  searchable={false}
                  ariaLabel="Ordenar productos"
                  value={sortBy}
                  onChange={(val) => setSortBy(val as SortOption)}
                  options={SORT_OPTIONS}
                />
              </div>

              <span className={styles.countBadge}>
                <strong className="tabular-nums">{availableProducts.length}</strong> disponibles
              </span>
            </div>
          </div>

          <div className={styles.categories}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.catBtn} ${category === cat ? styles.catActive : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}

            <button
              type="button"
              className={`${styles.favChip} ${onlyFavorites ? styles.favChipActive : ''}`}
              onClick={() => setOnlyFavorites((prev) => !prev)}
            >
              <Heart size={13} fill={onlyFavorites ? 'currentColor' : 'none'} />
              <span>Favoritos</span>
              {favCount > 0 && <span className={`${styles.favChipCount} tabular-nums`}>{favCount}</span>}
            </button>
          </div>
        </div>

        {availableProducts.length > 0 && (
          <div className="grid-products">
            {availableProducts.map(renderProductCard)}
          </div>
        )}

        {exhaustedProducts.length > 0 && (
          <div style={{ marginTop: 'var(--space-2xl)', textAlign: 'center' }}>
            <LrrButton
              variant="secondary"
              onClick={() => setShowAgotados(!showAgotados)}
              leftIcon={showAgotados ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            >
              {showAgotados ? 'Ocultar agotados' : `Ver ${exhaustedProducts.length} agotados`}
            </LrrButton>

            {showAgotados && (
              <div className="grid-products" style={{ marginTop: 'var(--space-lg)', opacity: 0.85 }}>
                {exhaustedProducts.map(renderProductCard)}
              </div>
            )}
          </div>
        )}

        {filtered.length === 0 && (
          <LrrEmptyState
            icon={<Search size={28} />}
            title={onlyFavorites ? 'Aún no tienes favoritos aquí' : 'No se encontraron productos'}
            description={
              onlyFavorites
                ? 'Toca el corazón en cualquier producto para guardarlo aquí y encontrarlo más rápido.'
                : 'Prueba buscando con otra palabra clave o seleccionando otra categoría.'
            }
            action={
              (search || category !== 'Todos' || onlyFavorites) && (
                <LrrButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('')
                    setCategory('Todos')
                    setOnlyFavorites(false)
                  }}
                >
                  Limpiar filtros
                </LrrButton>
              )
            }
          />
        )}
      </div>

      {/* Modal de vista rápida enriquecido */}
      <LrrModal
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.nombre}
        subtitle={selectedProduct?.tamano || undefined}
        maxWidth="580px"
      >
        {selectedProduct && (
          <div className={styles.modalBodyWrap}>
            <div className={styles.modalGallery}>
              <button
                type="button"
                className={`${styles.favBtn} ${isFavorite(selectedProduct.id) ? styles.favBtnActive : ''}`}
                aria-label="Alternar favorito"
                onClick={() => handleToggleFav(selectedProduct)}
              >
                <Heart size={17} fill={isFavorite(selectedProduct.id) ? 'currentColor' : 'none'} />
              </button>

              {modalImages.length > 0 ? (
                <Image
                  src={modalImages[safeModalImgIdx]}
                  alt={selectedProduct.nombre}
                  fill
                  style={{ objectFit: 'contain', padding: '16px' }}
                  sizes="(max-width: 600px) 90vw, 520px"
                />
              ) : (
                <Package size={76} color="var(--color-primary)" />
              )}

              {modalImages.length > 1 && (
                <>
                  <button
                    type="button"
                    className={`${styles.modalGalleryArrow} ${styles.modalGalleryPrev}`}
                    aria-label="Imagen anterior"
                    onClick={() =>
                      setModalImgIndex((prev) => (prev === 0 ? modalImages.length - 1 : prev - 1))
                    }
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.modalGalleryArrow} ${styles.modalGalleryNext}`}
                    aria-label="Siguiente imagen"
                    onClick={() =>
                      setModalImgIndex((prev) => (prev === modalImages.length - 1 ? 0 : prev + 1))
                    }
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {modalImages.length > 1 && (
              <div className={styles.modalThumbRow}>
                {modalImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    className={`${styles.modalThumb} ${safeModalImgIdx === idx ? styles.modalThumbActive : ''}`}
                    onClick={() => setModalImgIndex(idx)}
                    aria-label={`Miniatura ${idx + 1}`}
                  >
                    <Image
                      src={imgUrl}
                      alt={`${selectedProduct.nombre} ${idx + 1}`}
                      fill
                      style={{ objectFit: 'contain', padding: '4px' }}
                      sizes="56px"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className={styles.modalBadgesRow}>
              {selectedProduct.categoria && (
                <LrrBadge variant="primary">{selectedProduct.categoria}</LrrBadge>
              )}
              {selectedProduct.destacado && !modalOut && (
                <LrrBadge variant="warning" icon={<Star size={12} fill="currentColor" />}>
                  Destacado
                </LrrBadge>
              )}
              {modalMaxStock !== null && (
                <LrrBadge
                  variant={modalOut ? 'danger' : modalMaxStock <= 5 ? 'warning' : 'success'}
                  icon={modalOut ? <XCircle size={13} /> : <CheckCircle2 size={13} />}
                >
                  {modalOut
                    ? 'Agotado'
                    : modalMaxStock <= 5
                    ? `¡Últimas ${modalMaxStock} unidades!`
                    : `${modalMaxStock} disponibles`}
                </LrrBadge>
              )}
            </div>

            {selectedProduct.descripcion && (
              <p className={styles.modalDesc}>{selectedProduct.descripcion}</p>
            )}

            <div className={styles.modalPriceRow}>
              <p className={`${styles.modalPrice} tabular-nums`}>
                {fmtCOP(selectedProduct.precio)}
              </p>
              <span className={styles.modalCurrency}>COP</span>
            </div>

            {!modalOut && (
              <div className={styles.modalQtyRow}>
                <span className={styles.modalQtyLabel}>Cantidad:</span>
                <div className={styles.qtyPill}>
                  <button
                    type="button"
                    className={styles.qtyPillBtn}
                    aria-label="Disminuir cantidad"
                    onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  >
                    <Minus size={14} />
                  </button>
                  <span className={`${styles.qtyPillVal} tabular-nums`}>{modalQty}</span>
                  <button
                    type="button"
                    className={styles.qtyPillBtn}
                    aria-label="Aumentar cantidad"
                    disabled={modalMaxStock !== null && modalQty >= modalMaxStock}
                    onClick={() =>
                      setModalQty((q) =>
                        modalMaxStock !== null ? Math.min(modalMaxStock, q + 1) : q + 1
                      )
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            )}

            <div className={styles.modalCtaStack}>
              <LrrButton
                size="lg"
                fullWidth
                leftIcon={<ShoppingCart size={18} />}
                disabled={modalOut}
                onClick={() => {
                  const ok = handleAdd(selectedProduct, modalQty)
                  if (ok) setSelectedProduct(null)
                }}
              >
                {modalOut
                  ? 'Producto agotado'
                  : `Agregar al carrito · ${fmtCOP(selectedProduct.precio * modalQty)}`}
              </LrrButton>

              {WA_ENABLED && (
                <LrrLinkButton
                  href={buildProductWhatsAppUrl(selectedProduct, modalQty)}
                  external
                  variant="whatsapp"
                  fullWidth
                  leftIcon={<WhatsAppIcon size={17} />}
                >
                  Preguntar por WhatsApp
                </LrrLinkButton>
              )}
            </div>

            {relatedProducts.length > 0 && (
              <div className={styles.relatedSection}>
                <p className={styles.relatedTitle}>Completa tu limpieza</p>
                <div className={styles.relatedGrid}>
                  {relatedProducts.map((rel) => (
                    <div
                      key={rel.id}
                      className={styles.relatedCard}
                      onClick={() => openProductModal(rel)}
                    >
                      <div className={styles.relatedImg}>
                        {rel.imagen ? (
                          <Image
                            src={rel.imagen}
                            alt={rel.nombre}
                            fill
                            style={{ objectFit: 'contain', padding: '4px' }}
                            sizes="64px"
                          />
                        ) : (
                          <Package size={24} color="var(--color-primary)" />
                        )}
                      </div>
                      <div className={styles.relatedInfo}>
                        <span className={styles.relatedName}>{rel.nombre}</span>
                        <span className={`${styles.relatedPrice} tabular-nums`}>
                          {fmtCOP(rel.precio)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={styles.relatedAddBtn}
                        aria-label={`Agregar ${rel.nombre} al carrito`}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleAdd(rel, 1)
                        }}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </LrrModal>
    </section>
  )
}
