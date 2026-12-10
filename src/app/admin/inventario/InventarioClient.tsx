'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import {
  Boxes,
  Plus,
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
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import styles from './inventario.module.css'
import ProductoModal from './ProductoModal'

export default function AdminInventarioClient({ role }: { role?: string }) {
  const [productos, setProductos] = useState<ProductoAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [productoToEdit, setProductoToEdit] = useState<ProductoAPI | null>(null)
  const { toast } = useToast()

  const safeRole = role || 'admin'
  const isSuperAdmin = safeRole === 'superadmin'

  useEffect(() => {
    loadData()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetchProductos()
      if (res.ok) setProductos(res.data)
    } catch {
      toast('Error al cargar inventario', 'error')
    }
    setLoading(false)
  }

  const handleUpdate = async (
    id: string,
    accion: string,
    campo: string,
    valor: number | null
  ) => {
    try {
      const res = await postProductoAccion(accion, { id, [campo]: valor })
      if (res.ok) {
        toast('Actualizado exitosamente', 'success')
        setProductos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, [campo]: valor } : p))
        )
      } else {
        toast('Error al actualizar', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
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
      } else {
        toast('Error al eliminar', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
  }

  const filtered = productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(search.toLowerCase()) ||
      (p.categoria && p.categoria.toLowerCase().includes(search.toLowerCase()))
  )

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
            <span>Gestiona productos, precios, costos y existencias</span>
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
          marginBottom: '24px',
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

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : filtered.length === 0 ? (
        <LrrEmptyState
          icon={<Boxes size={28} />}
          title="No se encontraron productos"
          description="Ajusta la búsqueda o agrega un nuevo producto al catálogo."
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
                          <div className={styles.tamano}>{p.tamano}</div>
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
                            <Pencil size={11} /> Editar / Foto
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
                      <input
                        type="number"
                        defaultValue={p.stock ?? ''}
                        placeholder="∞"
                        onBlur={(e) => {
                          const val = e.target.value
                          const num = val === '' ? null : Number(val)
                          if (num !== p.stock) handleUpdate(p.id, 'actualizar_stock', 'stock', num)
                        }}
                        className={`${styles.numInput} tabular-nums ${p.stock === 0 ? styles.dangerText : ''}`}
                      />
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
