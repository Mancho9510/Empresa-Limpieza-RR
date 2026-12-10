'use client'

import { useState, useMemo } from 'react'
import Image from 'next/image'
import {
  ShoppingCart,
  Plus,
  Minus,
  Star,
  Package,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Search,
} from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import {
  LrrButton,
  LrrBadge,
  LrrModal,
  LrrSearchInput,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import { fmtCOP } from '@/lib/utils/format'
import type { ProductoAPI } from '@/lib/store/api-client'
import styles from './ProductGrid.module.css'

interface ProductGridProps {
  productos: ProductoAPI[]
}

export default function ProductGrid({ productos }: ProductGridProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todos')
  const [selectedProduct, setSelectedProduct] = useState<ProductoAPI | null>(null)
  const [showAgotados, setShowAgotados] = useState(false)
  const { items, addItem, updateQty } = useCart()
  const { toast } = useToast()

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
        (p.tamano || '').toLowerCase().includes(q)
      const matchCat = category === 'Todos' || p.categoria === category
      return matchSearch && matchCat
    })

    return list.sort((a, b) => {
      const isOutA = a.stock !== null && a.stock !== undefined && a.stock <= 0
      const isOutB = b.stock !== null && b.stock !== undefined && b.stock <= 0

      if (isOutA && !isOutB) return 1
      if (!isOutA && isOutB) return -1

      const hasImgA = Boolean(a.imagen)
      const hasImgB = Boolean(b.imagen)

      if (hasImgA && !hasImgB) return -1
      if (!hasImgA && hasImgB) return 1

      return a.nombre.localeCompare(b.nombre)
    })
  }, [productos, search, category])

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

  const getItemQty = (id: string) => items.find((i) => i.id === id)?.qty || 0

  const renderProductCard = (p: ProductoAPI, i: number) => {
    const qty = getItemQty(p.id)
    const isOutOfStock = p.stock !== null && p.stock !== undefined && p.stock <= 0

    return (
      <div
        key={p.id}
        id={`producto-${p.id}`}
        className={`lrr-card lrr-card-interactive ${styles.productCard} ${isOutOfStock ? styles.outOfStockCard : ''}`}
        style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
        onClick={() => setSelectedProduct(p)}
      >
        {p.destacado && !isOutOfStock && (
          <span className={styles.featured} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Star size={11} fill="currentColor" /> Destacado
          </span>
        )}
        {isOutOfStock && <span className={styles.agotadoBadge}>Agotado</span>}

        <div className={styles.cardEmoji}>
          {p.imagen ? (
            <div style={{ position: 'relative', width: '100%', height: '150px' }}>
              <Image
                src={p.imagen}
                alt={p.nombre}
                fill
                style={{ objectFit: 'contain' }}
                className={isOutOfStock ? styles.outOfStockImage : ''}
                sizes="(max-width: 640px) 160px, 260px"
              />
            </div>
          ) : (
            <Package size={54} color="var(--color-primary)" />
          )}
        </div>

        <div className={styles.cardBody}>
          <h3 className={styles.cardName}>{p.nombre}</h3>
          {p.tamano && <span className={styles.cardSize}>{p.tamano}</span>}
          {p.categoria && <span className={styles.cardCat}>{p.categoria}</span>}

          <div className={styles.cardFooter}>
            <span className={`${styles.cardPrice} tabular-nums`}>{fmtCOP(p.precio)}</span>

            <div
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
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-pill)',
                    padding: '3px 6px',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-icon btn-sm btn-secondary"
                    style={{ width: '30px', height: '30px', minHeight: '30px' }}
                    onClick={() => updateQty(p.id, qty - 1)}
                    aria-label="Quitar uno"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="tabular-nums" style={{ fontWeight: 800, minWidth: '18px', textAlign: 'center', fontSize: '0.88rem' }}>
                    {qty}
                  </span>
                  <button
                    type="button"
                    className="btn btn-icon btn-sm btn-secondary"
                    style={{ width: '30px', height: '30px', minHeight: '30px' }}
                    onClick={() => updateQty(p.id, qty + 1)}
                    aria-label="Agregar uno"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              ) : (
                <LrrButton
                  size="sm"
                  leftIcon={<Plus size={14} />}
                  onClick={() => handleAdd(p)}
                  id={`add-${p.id}`}
                >
                  Agregar
                </LrrButton>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const availableProducts = filtered.filter((p) => !(p.stock !== null && p.stock !== undefined && p.stock <= 0))
  const exhaustedProducts = filtered.filter((p) => p.stock !== null && p.stock !== undefined && p.stock <= 0)

  return (
    <section className={styles.section} id="productos">
      <div className="container">
        <h2 className="section-title">Nuestros Productos</h2>
        <p className="section-subtitle">Calidad premium que marca la diferencia en cada espacio</p>

        <div className={styles.filters}>
          <LrrSearchInput
            id="product-search"
            value={search}
            onChange={setSearch}
            placeholder="Buscar productos, aromas o categorías..."
            style={{ maxWidth: '420px' }}
          />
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
            title="No se encontraron productos"
            description="Prueba buscando con otra palabra clave o seleccionando otra categoría."
            action={
              (search || category !== 'Todos') && (
                <LrrButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('')
                    setCategory('Todos')
                  }}
                >
                  Limpiar filtros
                </LrrButton>
              )
            }
          />
        )}
      </div>

      <LrrModal
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.nombre}
        subtitle={selectedProduct?.tamano || undefined}
        maxWidth="460px"
      >
        {selectedProduct && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
            <div
              style={{
                width: '100%',
                height: '210px',
                position: 'relative',
                background: 'var(--bg-tertiary)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {selectedProduct.imagen ? (
                <Image
                  src={selectedProduct.imagen}
                  alt={selectedProduct.nombre}
                  fill
                  style={{ objectFit: 'contain', padding: '14px' }}
                  sizes="(max-width: 600px) 90vw, 420px"
                />
              ) : (
                <Package size={72} color="var(--color-primary)" />
              )}
            </div>

            {selectedProduct.categoria && (
              <LrrBadge variant="primary">{selectedProduct.categoria}</LrrBadge>
            )}

            {selectedProduct.descripcion && (
              <p className={styles.modalDesc} style={{ margin: 0 }}>
                {selectedProduct.descripcion}
              </p>
            )}

            <p className={`${styles.modalPrice} tabular-nums`} style={{ margin: '4px 0' }}>
              {fmtCOP(selectedProduct.precio)}
            </p>

            {selectedProduct.stock !== null && selectedProduct.stock !== undefined && (
              <LrrBadge
                variant={selectedProduct.stock > 0 ? 'success' : 'danger'}
                icon={selectedProduct.stock > 0 ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
              >
                {selectedProduct.stock > 0 ? `${selectedProduct.stock} disponibles` : 'Agotado'}
              </LrrBadge>
            )}

            <LrrButton
              size="lg"
              fullWidth
              leftIcon={<ShoppingCart size={18} />}
              disabled={
                selectedProduct.stock !== null &&
                selectedProduct.stock !== undefined &&
                selectedProduct.stock <= 0
              }
              onClick={() => {
                handleAdd(selectedProduct)
                setSelectedProduct(null)
              }}
              style={{ marginTop: '6px' }}
            >
              Agregar al carrito
            </LrrButton>
          </div>
        )}
      </LrrModal>
    </section>
  )
}
