'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Tag, Plus, Pencil, Trash2, Save, CheckCircle2, Hash } from 'lucide-react'
import {
  fetchCupones,
  postCupon,
  patchCupon,
  deleteCupon,
  type CuponAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrBadge,
  LrrStatCard,
  LrrSearchInput,
  LrrSectionHeader,
  LrrModal,
  LrrConfirmModal,
  LrrTextInput,
  LrrNumberInput,
  LrrSelect,
  LrrSwitch,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'
import styles from './cupones.module.css'

export default function CuponesClient({ role }: { role: string }) {
  const [cupones, setCupones] = useState<CuponAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CuponAPI | null>(null)
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<CuponAPI | null>(null)

  const [form, setForm] = useState({
    codigo: '',
    descripcion: '',
    tipo: 'PORCENTAJE' as 'PORCENTAJE' | 'VALOR_FIJO',
    valor: 10,
    usos_maximos: null as number | null,
    vencimiento: '',
    activo: true,
  })

  const { toast } = useToast()
  const isSuperAdmin = role === 'superadmin'

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchCupones()
      if (res.ok) setCupones(res.data)
    } catch {
      toast('Error al cargar cupones', 'error')
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    let cancelled = false
    fetchCupones()
      .then((res) => {
        if (!cancelled && res.ok) setCupones(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar cupones', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [toast])

  const openCreate = () => {
    setEditing(null)
    setForm({
      codigo: '',
      descripcion: '',
      tipo: 'PORCENTAJE',
      valor: 10,
      usos_maximos: null,
      vencimiento: '',
      activo: true,
    })
    setModalOpen(true)
  }

  const openEdit = (c: CuponAPI) => {
    setEditing(c)
    setForm({
      codigo: c.codigo,
      descripcion: c.descripcion || '',
      tipo: c.tipo,
      valor: Number(c.valor),
      usos_maximos: c.usos_maximos ?? null,
      vencimiento: c.vencimiento ? c.vencimiento.slice(0, 10) : '',
      activo: Boolean(c.activo),
    })
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.codigo.trim()) {
      toast('Ingresa un código de cupón', 'warning')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        codigo: form.codigo.toUpperCase().trim(),
        descripcion: form.descripcion.trim(),
        tipo: form.tipo,
        valor: Number(form.valor),
        usos_maximos: form.usos_maximos,
        vencimiento: form.vencimiento || null,
        activo: form.activo,
      }
      const res = editing ? await patchCupon(payload) : await postCupon(payload)
      if (res.ok) {
        toast(editing ? 'Cupón actualizado' : 'Cupón creado', 'success')
        setModalOpen(false)
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        await loadData()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al guardar cupón', 'error')
    }
    setSaving(false)
  }

  const handleToggleActivo = async (c: CuponAPI, next: boolean) => {
    try {
      const res = await patchCupon({ id: c.id, activo: next })
      if (res.ok) {
        setCupones((prev) => prev.map((x) => (x.id === c.id ? { ...x, activo: next } : x)))
        toast(next ? `Cupón ${c.codigo} activado` : `Cupón ${c.codigo} desactivado`, 'success')
        window.dispatchEvent(new Event('lrr-admin-refresh'))
      }
    } catch {
      toast('No se pudo actualizar el cupón', 'error')
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      const res = await deleteCupon(toDelete.id)
      if (res.ok) {
        toast(`Cupón ${toDelete.codigo} eliminado`, 'success')
        setToDelete(null)
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        await loadData()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al eliminar', 'error')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return cupones
    return cupones.filter(
      (c) =>
        c.codigo.toLowerCase().includes(q) ||
        (c.descripcion || '').toLowerCase().includes(q)
    )
  }, [cupones, search])

  const stats = {
    total: cupones.length,
    activos: cupones.filter((c) => c.activo).length,
    usos: cupones.reduce((sum, c) => sum + Number(c.usos_actuales || 0), 0),
  }

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Cupones y Descuentos"
        subtitle="Crea códigos promocionales en porcentaje o valor fijo COP"
        icon={<Tag size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <LrrSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar código..."
              compact
            />
            <LrrButton size="sm" leftIcon={<Plus size={15} />} onClick={openCreate}>
              Nuevo Cupón
            </LrrButton>
          </div>
        }
      />

      <div className={styles.statsGrid}>
        <LrrStatCard label="Total Cupones" value={stats.total} icon={<Tag size={16} />} accent="primary" />
        <LrrStatCard label="Cupones Activos" value={stats.activos} icon={<CheckCircle2 size={16} />} accent="success" />
        <LrrStatCard label="Usos Acumulados" value={stats.usos} icon={<Hash size={16} />} accent="info" />
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : filtered.length === 0 ? (
        <LrrEmptyState
          icon={<Tag size={28} />}
          title="No hay cupones registrados"
          description="Crea tu primer cupón promocional para campañas o clientes VIP."
          action={
            <LrrButton leftIcon={<Plus size={15} />} onClick={openCreate}>
              Crear Cupón
            </LrrButton>
          }
        />
      ) : (
        <div className={`lrr-card ${styles.tableWrapper}`} style={{ padding: 0 }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Código</th>
                <th>Descuento</th>
                <th>Usos</th>
                <th>Vencimiento</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const expired = Boolean(c.vencimiento && new Date(c.vencimiento) < new Date())
                return (
                  <tr key={c.id}>
                    <td>
                      <code className={styles.codeBadge}>{c.codigo}</code>
                      {c.descripcion && (
                        <p className={styles.desc}>{c.descripcion}</p>
                      )}
                    </td>
                    <td>
                      <LrrBadge variant="primary">
                        {c.tipo === 'PORCENTAJE' ? `${c.valor}% OFF` : `${fmtCOP(c.valor)} OFF`}
                      </LrrBadge>
                    </td>
                    <td className="tabular-nums">
                      {c.usos_actuales || 0} / {c.usos_maximos ?? '∞'}
                    </td>
                    <td>
                      {c.vencimiento ? (
                        <span style={{ color: expired ? 'var(--color-error)' : undefined }}>
                          {fmtDateCO(c.vencimiento)} {expired ? '(Vencido)' : ''}
                        </span>
                      ) : (
                        'Sin vencimiento'
                      )}
                    </td>
                    <td>
                      <LrrSwitch
                        checked={Boolean(c.activo)}
                        onChange={(checked) => handleToggleActivo(c, checked)}
                        label={c.activo ? 'Activo' : 'Inactivo'}
                      />
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <LrrButton
                          variant="ghost"
                          size="sm"
                          leftIcon={<Pencil size={13} />}
                          onClick={() => openEdit(c)}
                        >
                          Editar
                        </LrrButton>
                        {isSuperAdmin && (
                          <LrrButton
                            variant="danger"
                            size="sm"
                            leftIcon={<Trash2 size={13} />}
                            onClick={() => setToDelete(c)}
                          >
                            Eliminar
                          </LrrButton>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <LrrModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Editar ${editing.codigo}` : 'Nuevo Cupón'}
        icon={<Tag size={18} />}
        maxWidth="540px"
        footer={
          <>
            <LrrButton variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancelar
            </LrrButton>
            <LrrButton
              type="submit"
              form="cupon-modal-form"
              size="sm"
              loading={saving}
              leftIcon={<Save size={15} />}
            >
              Guardar Cupón
            </LrrButton>
          </>
        }
      >
        <form id="cupon-modal-form" onSubmit={handleSave} className={styles.formGrid}>
          <LrrTextInput
            label="Código *"
            required
            placeholder="Ej: BIENVENIDO10"
            value={form.codigo}
            onChange={(v) => setForm({ ...form, codigo: v.toUpperCase() })}
          />
          <LrrSelect
            label="Tipo de descuento"
            searchable={false}
            value={form.tipo}
            onChange={(v) => setForm({ ...form, tipo: v as 'PORCENTAJE' | 'VALOR_FIJO' })}
            options={[
              { value: 'PORCENTAJE', label: 'Porcentaje (%)' },
              { value: 'VALOR_FIJO', label: 'Valor fijo (COP)' },
            ]}
          />
          <LrrNumberInput
            label={form.tipo === 'PORCENTAJE' ? 'Porcentaje (%) *' : 'Valor descuento (COP) *'}
            required
            max={form.tipo === 'PORCENTAJE' ? 100 : undefined}
            unit={form.tipo === 'PORCENTAJE' ? '%' : 'COP'}
            value={form.valor}
            onChange={(v) => setForm({ ...form, valor: Number(v || 0) })}
          />
          <LrrNumberInput
            label="Usos máximos (vacío = ilimitado)"
            allowNull
            placeholder="∞"
            value={form.usos_maximos}
            onChange={(v) => setForm({ ...form, usos_maximos: v })}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label className="form-label" htmlFor="cupon-venc">Fecha límite (opcional)</label>
            <input
              id="cupon-venc"
              type="date"
              className="form-input"
              value={form.vencimiento}
              onChange={(e) => setForm({ ...form, vencimiento: e.target.value })}
            />
          </div>
          <LrrTextInput
            label="Descripción interna"
            placeholder="Ej: Campaña mayo"
            value={form.descripcion}
            onChange={(v) => setForm({ ...form, descripcion: v })}
          />
          <div style={{ gridColumn: '1 / -1' }}>
            <LrrSwitch
              checked={form.activo}
              onChange={(checked) => setForm({ ...form, activo: checked })}
              label="Cupón activo"
              description="Los clientes podrán aplicarlo en el carrito y checkout."
            />
          </div>
        </form>
      </LrrModal>

      <LrrConfirmModal
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar cupón"
        message={`¿Seguro que deseas eliminar el cupón ${toDelete?.codigo}?`}
        confirmText="Eliminar"
        variant="danger"
      />
    </div>
  )
}
