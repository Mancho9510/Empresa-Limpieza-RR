'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Package, Upload, Trash2, Save, X } from 'lucide-react'
import { uploadImagenProducto, type ProductoAPI } from '@/lib/store/api-client'
import {
  LrrButton,
  LrrModal,
  LrrConfirmModal,
  LrrTextInput,
  LrrTextArea,
  LrrNumberInput,
  LrrSwitch,
  useToast,
} from '@/components/ui'
import styles from './inventario.module.css'

interface ProductoModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: Record<string, unknown>) => Promise<void>
  onDelete?: (id: string) => Promise<void>
  producto?: ProductoAPI | null
  role: string
}

type ImageSlotKey = 'imagen' | 'imagen2' | 'imagen3'

const IMAGE_SLOTS: ReadonlyArray<{ key: ImageSlotKey; slot: '1' | '2' | '3'; label: string }> = [
  { key: 'imagen', slot: '1', label: 'Principal' },
  { key: 'imagen2', slot: '2', label: 'Foto 2' },
  { key: 'imagen3', slot: '3', label: 'Foto 3' },
]

export default function ProductoModal(props: ProductoModalProps) {
  if (!props.isOpen) return null
  return <ProductoModalInner key={props.producto?.id ?? 'new'} {...props} />
}

function ProductoModalInner({
  isOpen,
  onClose,
  onSave,
  onDelete,
  producto,
  role,
}: ProductoModalProps) {
  const isSuperAdmin = role === 'superadmin'
  const isEditing = Boolean(producto)
  const { toast } = useToast()

  const [formData, setFormData] = useState(() =>
    producto
      ? {
          nombre: producto.nombre || '',
          tamano: producto.tamano || '',
          categoria: producto.categoria || '',
          emoji: producto.emoji || '',
          descripcion: producto.descripcion || '',
          precio: producto.precio || 0,
          costo: producto.costo || 0,
          stock: producto.stock !== null ? producto.stock : null,
          imagen: producto.imagen || '',
          imagen2: producto.imagen2 || '',
          imagen3: producto.imagen3 || '',
          destacado: Boolean(producto.destacado),
        }
      : {
          nombre: '',
          tamano: '',
          categoria: '',
          emoji: '',
          descripcion: '',
          precio: 0,
          costo: 0,
          stock: 0 as number | null,
          imagen: '',
          imagen2: '',
          imagen3: '',
          destacado: false,
        }
  )

  const [loading, setLoading] = useState(false)
  const [uploadingSlot, setUploadingSlot] = useState<ImageSlotKey | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  const handleImageUpload = async (
    key: ImageSlotKey,
    slot: '1' | '2' | '3',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingSlot(key)
    try {
      const res = await uploadImagenProducto(file, slot)
      if (res.ok && res.url) {
        setFormData((prev) => ({ ...prev, [key]: res.url }))
        toast('Imagen subida correctamente', 'success')
      } else {
        toast('Error al subir la imagen', 'error')
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error de red', 'error')
    }
    setUploadingSlot(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const submitData: Record<string, unknown> = { ...formData }
    if (!isSuperAdmin && isEditing) {
      delete submitData.precio
      delete submitData.costo
    }

    try {
      await onSave(submitData)
      onClose()
    } catch {
      // Handled in parent
    }
    setLoading(false)
  }

  return (
    <>
      <LrrModal
        isOpen={isOpen}
        onClose={onClose}
        title={isEditing ? 'Editar Producto' : 'Nuevo Producto'}
        subtitle="Configura los datos comerciales, existencias y hasta 3 fotos"
        icon={<Package size={18} />}
        maxWidth="660px"
        footer={
          <>
            {isEditing && onDelete && isSuperAdmin && producto && (
              <LrrButton
                variant="danger"
                size="sm"
                leftIcon={<Trash2 size={15} />}
                onClick={() => setConfirmDeleteOpen(true)}
                style={{ marginRight: 'auto' }}
              >
                Eliminar
              </LrrButton>
            )}
            <LrrButton variant="secondary" size="sm" onClick={onClose}>
              Cancelar
            </LrrButton>
            <LrrButton
              type="submit"
              form="producto-modal-form"
              size="sm"
              loading={loading}
              disabled={Boolean(uploadingSlot)}
              leftIcon={<Save size={15} />}
            >
              Guardar Producto
            </LrrButton>
          </>
        }
      >
        <form id="producto-modal-form" onSubmit={handleSubmit}>
          <div className={styles.formGrid} style={{ marginBottom: 0 }}>
            <LrrTextInput
              label="Nombre *"
              required
              value={formData.nombre}
              onChange={(v) => setFormData({ ...formData, nombre: v })}
            />
            <LrrTextInput
              label="Categoría"
              value={formData.categoria}
              onChange={(v) => setFormData({ ...formData, categoria: v })}
            />
            <LrrTextInput
              label="Tamaño"
              value={formData.tamano}
              onChange={(v) => setFormData({ ...formData, tamano: v })}
            />
            <LrrNumberInput
              label="Stock inicial (vacío = infinito)"
              allowNull
              allowZeroDisplay
              placeholder="∞"
              value={formData.stock}
              onChange={(v) => setFormData({ ...formData, stock: v })}
            />

            <LrrNumberInput
              label={`Precio (COP) ${isSuperAdmin ? '*' : '(Solo SuperAdmin)'}`}
              required
              allowZeroDisplay
              disabled={!isSuperAdmin && isEditing}
              unit="COP"
              value={formData.precio}
              onChange={(v) => setFormData({ ...formData, precio: Number(v || 0) })}
            />
            <LrrNumberInput
              label={`Costo (COP) ${isSuperAdmin ? '*' : '(Solo SuperAdmin)'}`}
              required
              allowZeroDisplay
              disabled={!isSuperAdmin && isEditing}
              unit="COP"
              value={formData.costo}
              onChange={(v) => setFormData({ ...formData, costo: Number(v || 0) })}
            />

            <div className={styles.fullWidth}>
              <LrrSwitch
                checked={formData.destacado}
                onChange={(checked) => setFormData({ ...formData, destacado: checked })}
                label="Producto destacado"
                description="Se muestra en el carrusel principal y con insignia destacada."
              />
            </div>

            <div className={styles.fullWidth}>
              <LrrTextArea
                label="Descripción"
                value={formData.descripcion}
                onChange={(v) => setFormData({ ...formData, descripcion: v })}
                rows={3}
              />
            </div>

            <div className={`${styles.field} ${styles.fullWidth}`}>
              <label className="form-label">Galería del Producto (hasta 3 fotos)</label>
              <div className={styles.imageSlotsGrid}>
                {IMAGE_SLOTS.map(({ key, slot, label }) => {
                  const url = formData[key]
                  const isBusy = uploadingSlot === key
                  return (
                    <div key={key} className={styles.imageSlotCard}>
                      <span className={styles.imageSlotLabel}>{label}</span>
                      {url && (
                        <button
                          type="button"
                          className={styles.imageRemoveBtn}
                          aria-label={`Quitar ${label}`}
                          onClick={() => setFormData((prev) => ({ ...prev, [key]: '' }))}
                        >
                          <X size={13} />
                        </button>
                      )}
                      <label className={styles.imageSlotDrop}>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          disabled={Boolean(uploadingSlot)}
                          onChange={(e) => handleImageUpload(key, slot, e)}
                        />
                        {isBusy ? (
                          <span className={styles.imageSlotHint}>Subiendo...</span>
                        ) : url ? (
                          <Image
                            src={url}
                            alt={label}
                            width={140}
                            height={110}
                            unoptimized
                            className={styles.imageSlotPreview}
                          />
                        ) : (
                          <span className={styles.imageSlotHint}>
                            <Upload size={16} color="var(--color-primary)" />
                            <span>Subir</span>
                          </span>
                        )}
                      </label>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </form>
      </LrrModal>

      <LrrConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          if (producto && onDelete) await onDelete(producto.id)
        }}
        title="Eliminar producto"
        message={`¿Seguro que deseas eliminar "${producto?.nombre}" del catálogo?`}
        confirmText="Eliminar"
        variant="danger"
      />
    </>
  )
}
