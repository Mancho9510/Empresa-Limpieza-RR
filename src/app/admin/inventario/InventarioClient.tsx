'use client'

import { useState, useEffect, useMemo } from 'react'
import Image from 'next/image'
import {
  Boxes,
  Plus,
  Minus,
  Pencil,
  Package,
  AlertTriangle,
  XCircle,
  ShieldCheck,
} from 'lucide-react'
import { fetchProductos, postProductoAccion, type ProductoAPI } from '@/lib/store/api-client'
import {
  LrrButton,
  LrrBadge,
  LrrStatCard,
  LrrSearchInput,
  LrrSectionHeader,
  LrrSelect,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import styles from './inventario.module.css'
import ProductoModal from './ProductoModal'

type StockFilter = 'all' | 'low' | 'out'

interface AdminInventarioClientProps {
  role?: string
  initialFilter?: StockFilter
  initialSearch?: string
}

export default function AdminInventarioClient({
  role,
  initialFilter = 'all',
  initialSearch = '',
}: AdminInventarioClientProps) {
  const [productos, setProductos] = useState<ProductoAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(initialSearch)
  const [catFilter, setCatFilter] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>(initialFilter)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [productoToEdit, setProductoToEdit] = useState<ProductoAPI | null>(null)
  const { toast } = useToast()

  const safeRole = role || 'admin'
  const isSuperAdmin = safeRole === 'superadmin'

  useEffect(() => {
    let cancelled = false
    fetchProductos()
      .then((res) => {
        if (!cancelled && res.ok) setProductos(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar inventario', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [toast])

  const handleUpdate = async (
    id: string,
    accion: string,
    campo: string,
    valor: number | null
  ) => {
    setSavingId(id)
    try {
      const res = await postProductoAccion(accion, { id, [campo]: valor })
      if (res.ok) {
        toast('Actualizado exitosamente', 'success')
        setProductos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, [campo]: valor } : p))
        )
        window.dispatchEvent(new Event('lrr-admin-refresh'))
      } else {
        toast('Error al actualizar', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
    setSavingId(null)
  }

  const handleSaveProducto = async (data: Record<string, unknown>) => {
    try {
      const isEditing = Boolean(productoToEdit)
      const payload = isEditing ? { ...data, id: productoToEdit!.id } : data
      const accion = isEditing ? 'editar' : 'crear'

      const res = await postProductoAccion(accion, payload)
      if (res.ok && res.data) {
        toast(isEditing ? 'Producto actualizado' : 'Producto creado', 'success')
        if (isEditing) {
          setProductos((prev) =>
            prev.map((p) => (p.id === productoToEdit!.id ? (res.data as ProductoAPI) : p))
          )
        } else {
          setProductos((prev) => [...prev, res.data as ProductoAPI])
        }
        window.dispatchEvent(new Event('lrr-admin-refresh'))
      } else {
        throw new Error('Error en respuesta')
      }
    } catch {
      toast('Error al guardar el producto', 'error')
      throw new Error('save_failed')
    }
  }

  const handleDeleteProducto = async (id: string) => {
    try {
      const res = await postProductoAccion('eliminar', { id })
      if (res.ok) {
        toast('Producto eliminado', 'success')
        setProductos((prev) => prev.filter((p) => p.id !== id))
        setIsModalOpen(false)
        window.dispatchEvent(new Event('lrr-admin-refresh'))
      } else {
        toast('Error al eliminar', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
  }

  const categoryOptions = useMemo(() => {
    const cats = Array.from(new Set(productos.map((p) => p.categoria).filter(Boolean))).sort()
    return [
      { value: '', label: 'Todas las categorías' },
      ...cats.map((c) => ({ value: c, label: c })),
    ]
  }, [productos])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return productos.filter((p) => {
      const matchSearch =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        (p.categoria && p.categoria.toLowerCase().includes(q))
      const matchCat = !catFilter || p.categoria === catFilter
      const matchStock =
        stockFilter === 'all'
          ? true
          : stockFilter === 'out'
          ? p.stock === 0
          : p.stock !== null && p.stock <= 5
      return matchSearch && matchCat && matchStock
    })
  }, [productos, search, catFilter, stockFilter])

  const stats = {
    total: productos.length,
    agotados: productos.filter((p) => p.stock === 0).length,
    bajos: productos.filter((p) => p.stock !== null && p.stock > 0 && p.stock <= 5).length,
  }

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Inventario y Catálogo"
        subtitle={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>Gestiona productos, precios, costos, fotos y existencias</span>
            <LrrBadge variant={isSuperAdmin ? 'success' : 'info'} icon={<ShieldCheck size={12} />}>
              Rol: {safeRole.toUpperCase()}
            </LrrBadge>
          </span>
        }
        icon={<Boxes size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <LrrSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar producto..."
              compact
            />
            <LrrButton
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => {
                setProductoToEdit(null)
                setIsModalOpen(true)
              }}
            >
              Agregar Producto
            </LrrButton>
          </div>
        }
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <LrrStatCard
          label="Total Productos"
          value={stats.total}
          icon={<Package size={16} />}
          accent="primary"
        />
        <LrrStatCard
          label="Agotados (Stock 0)"
          value={stats.agotados}
          icon={<XCircle size={16} />}
          accent="danger"
        />
        <LrrStatCard
          label="Stock Bajo (≤ 5)"
          value={stats.bajos}
          icon={<AlertTriangle size={16} />}
          accent="warning"
        />
      </div>

      {/* Filtros rápidos de categoría y estado de stock */}
      <div className={styles.filterBar}>
        <div className={styles.statusChips}>
          {[
            { id: 'all' as const, label: 'Todos' },
            { id: 'low' as const, label: `Stock crítico (${stats.bajos + stats.agotados})` },
            { id: 'out' as const, label: `Agotados (${stats.agotados})` },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`${styles.filterChip} ${stockFilter === chip.id ? styles.filterChipActive : ''}`}
              onClick={() => setStockFilter(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div style={{ minWidth: '200px' }}>
          <LrrSelect
            compact
            searchable={false}
            value={catFilter}
            onChange={setCatFilter}
            options={categoryOptions}
            ariaLabel="Filtrar por categoría"
          />
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : filtered.length === 0 ? (
        <LrrEmptyState
          icon={<Boxes size={28} />}
          title="No se encontraron productos"
          description="Ajusta la búsqueda o los filtros para ver otros productos."
        />
      ) : (
        <div className={`lrr-card ${styles.tableWrapper}`} style={{ padding: 0 }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Costo (COP)</th>
                <th>Precio (COP)</th>
                <th>Rentabilidad</th>
                <th>Stock</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const gananciaPct =
                  p.costo > 0 && p.precio > 0
                    ? Math.round(((p.precio - p.costo) / p.precio) * 100)
                    : 0
                const photoCount = [p.imagen, p.imagen2, p.imagen3].filter(Boolean).length
                const isSaving = savingId === p.id
                return (
                  <tr key={p.id} className={p.stock === 0 ? styles.rowAgotado : ''}>
                    <td>
                      <div className={styles.prodInfo}>
                        {p.imagen ? (
                          <Image
                            src={p.imagen}
                            alt={p.nombre}
                            width={42}
                            height={42}
                            unoptimized
                            style={{ borderRadius: 10, objectFit: 'cover' }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: 10,
                              background: 'var(--bg-tertiary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--color-primary)',
                            }}
                          >
                            <Package size={18} />
                          </div>
                        )}
                        <div>
                          <strong>{p.nombre}</strong>
                          <div className={styles.tamano}>
                            {p.tamano}
                            {photoCount > 1 ? ` · ${photoCount} fotos` : ''}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setProductoToEdit(p)
                              setIsModalOpen(true)
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--color-primary)',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              padding: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              marginTop: '2px',
                            }}
                          >
                            <Pencil size={11} /> Editar / Fotos
                          </button>
                        </div>
                      </div>
                    </td>
                    <td>{p.categoria || 'General'}</td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        defaultValue={p.costo}
                        disabled={!isSuperAdmin}
                        onBlur={(e) => {
                          if (!isSuperAdmin) return
                          const v = Number(e.target.value)
                          if (v !== p.costo) handleUpdate(p.id, 'actualizar_costo', 'costo', v)
                        }}
                        className={`${styles.numInput} tabular-nums`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        defaultValue={p.precio}
                        disabled={!isSuperAdmin}
                        onBlur={(e) => {
                          if (!isSuperAdmin) return
                          const v = Number(e.target.value)
                          if (v !== p.precio) handleUpdate(p.id, 'actualizar_precio', 'precio', v)
                        }}
                        className={`${styles.numInput} tabular-nums`}
                      />
                    </td>
                    <td>
                      <LrrBadge variant={gananciaPct < 30 ? 'warning' : 'success'}>
                        <span className="tabular-nums">{gananciaPct}%</span>
                      </LrrBadge>
                    </td>
                    <td>
                      <div className={styles.stockControl}>
                        {p.stock !== null && (
                          <button
                            type="button"
                            className={styles.stockStepBtn}
                            disabled={isSaving || p.stock <= 0}
                            aria-label="Restar 1 al stock"
                            onClick={() =>
                              handleUpdate(
                                p.id,
                                'actualizar_stock',
                                'stock',
                                Math.max(0, (p.stock ?? 0) - 1)
                              )
                            }
                          >
                            <Minus size={12} />
                          </button>
                        )}
                        <input
                          key={`${p.id}-${p.stock ?? 'inf'}`}
                          type="number"
                          defaultValue={p.stock ?? ''}
                          placeholder="∞"
                          disabled={isSaving}
                          onBlur={(e) => {
                            const val = e.target.value
                            const num = val === '' ? null : Math.max(0, Number(val))
                            if (num !== p.stock) handleUpdate(p.id, 'actualizar_stock', 'stock', num)
                          }}
                          className={`${styles.numInput} ${styles.stockNumInput} tabular-nums ${
                            p.stock === 0 ? styles.dangerText : ''
                          }`}
                        />
                        {p.stock !== null && (
                          <button
                            type="button"
                            className={styles.stockStepBtn}
                            disabled={isSaving}
                            aria-label="Sumar 1 al stock"
                            onClick={() =>
                              handleUpdate(
                                p.id,
                                'actualizar_stock',
                                'stock',
                                (p.stock ?? 0) + 1
                              )
                            }
                          >
                            <Plus size={12} />
                          </button>
                        )}
                        {isSaving && <span className={styles.savingTag}>Guardando...</span>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProductoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        producto={productoToEdit}
        onSave={handleSaveProducto}
        onDelete={handleDeleteProducto}
        role={safeRole}
      />
    </div>
  )
}
