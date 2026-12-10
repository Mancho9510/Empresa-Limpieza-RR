'use client'

import { useState, useEffect, useCallback } from 'react'
import { Factory, Plus, Search, Phone, Pencil, Save } from 'lucide-react'
import { fetchProveedores, postProveedor, type ProveedorAPI } from '@/lib/store/api-client'
import {
  LrrButton,
  LrrBadge,
  LrrSearchInput,
  LrrSectionHeader,
  LrrModal,
  LrrTextInput,
  LrrTextArea,
  LrrSelect,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import { buildWhatsAppUrl } from '@/lib/config/brand'
import styles from './proveedores.module.css'

export default function AdminProveedoresClient() {
  const [proveedores, setProveedores] = useState<ProveedorAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<Partial<ProveedorAPI>>({ estado: 'activo' })
  const { toast } = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchProveedores({ q: search })
      if (res.ok) setProveedores(res.data)
    } catch {
      toast('Error al cargar proveedores', 'error')
    }
    setLoading(false)
  }, [search, toast])

  useEffect(() => {
    let cancelled = false
    fetchProveedores({ q: '' })
      .then((res) => {
        if (!cancelled && res.ok) setProveedores(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar proveedores', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [toast])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await postProveedor(form)
      if (res.ok) {
        toast('Proveedor guardado con éxito', 'success')
        setShowModal(false)
        await loadData()
      } else {
        toast('Error al guardar', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
    setSaving(false)
  }

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Proveedores"
        subtitle="Directorio de proveedores de materias primas y envases"
        icon={<Factory size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <LrrSearchInput
              value={search}
              onChange={setSearch}
              onEnter={loadData}
              placeholder="Buscar por nombre, contacto..."
              compact
            />
            <LrrButton
              variant="secondary"
              size="sm"
              leftIcon={<Search size={15} />}
              onClick={loadData}
            >
              Buscar
            </LrrButton>
            <LrrButton
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => {
                setForm({ estado: 'activo' })
                setShowModal(true)
              }}
            >
              Nuevo Proveedor
            </LrrButton>
          </div>
        }
      />

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : proveedores.length === 0 ? (
        <LrrEmptyState
          icon={<Factory size={28} />}
          title="No se encontraron proveedores"
          description="Registra tus proveedores para mantener sus contactos a la mano."
          action={
            <LrrButton
              leftIcon={<Plus size={16} />}
              onClick={() => {
                setForm({ estado: 'activo' })
                setShowModal(true)
              }}
            >
              Agregar Proveedor
            </LrrButton>
          }
        />
      ) : (
        <div className={`lrr-card ${styles.tableWrapper}`} style={{ padding: 0 }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Empresa / Marca</th>
                <th>Contacto</th>
                <th>Teléfono</th>
                <th>Email</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {proveedores.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nombre}</strong>
                  </td>
                  <td>{p.contacto || '—'}</td>
                  <td>
                    {p.telefono ? (
                      <a
                        href={buildWhatsAppUrl(p.telefono)}
                        target="_blank"
                        rel="noreferrer"
                        className={`${styles.phoneLink} tabular-nums`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      >
                        <Phone size={13} /> {p.telefono}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{p.email || '—'}</td>
                  <td>
                    <LrrBadge variant={p.estado === 'activo' ? 'success' : 'danger'}>
                      {p.estado === 'activo' ? 'Activo' : 'Inactivo'}
                    </LrrBadge>
                  </td>
                  <td>
                    <LrrButton
                      variant="ghost"
                      size="sm"
                      leftIcon={<Pencil size={13} />}
                      onClick={() => {
                        setForm(p)
                        setShowModal(true)
                      }}
                    >
                      Editar
                    </LrrButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <LrrModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={form.id ? 'Editar Proveedor' : 'Nuevo Proveedor'}
        icon={<Factory size={18} />}
        maxWidth="580px"
        footer={
          <>
            <LrrButton variant="secondary" size="sm" onClick={() => setShowModal(false)}>
              Cancelar
            </LrrButton>
            <LrrButton
              type="submit"
              form="proveedor-modal-form"
              size="sm"
              loading={saving}
              leftIcon={<Save size={15} />}
            >
              Guardar Proveedor
            </LrrButton>
          </>
        }
      >
        <form id="proveedor-modal-form" onSubmit={handleSave} className={styles.formGrid} style={{ padding: 0 }}>
          <LrrTextInput
            label="Nombre Empresa / Marca *"
            required
            value={form.nombre || ''}
            onChange={(v) => setForm({ ...form, nombre: v })}
          />
          <LrrTextInput
            label="Contacto (Persona responsable)"
            value={form.contacto || ''}
            onChange={(v) => setForm({ ...form, contacto: v })}
          />
          <LrrTextInput
            label="Teléfono / WhatsApp"
            value={form.telefono || ''}
            onChange={(v) => setForm({ ...form, telefono: v })}
          />
          <LrrTextInput
            label="Email"
            type="email"
            value={form.email || ''}
            onChange={(v) => setForm({ ...form, email: v })}
          />
          <LrrSelect
            label="Estado"
            searchable={false}
            value={form.estado || 'activo'}
            onChange={(v) => setForm({ ...form, estado: v })}
            options={[
              { value: 'activo', label: 'Activo' },
              { value: 'inactivo', label: 'Inactivo' },
            ]}
          />
          <div style={{ gridColumn: '1 / -1' }}>
            <LrrTextArea
              label="Notas Adicionales"
              rows={3}
              value={form.notas || ''}
              onChange={(v) => setForm({ ...form, notas: v })}
            />
          </div>
        </form>
      </LrrModal>
    </div>
  )
}
