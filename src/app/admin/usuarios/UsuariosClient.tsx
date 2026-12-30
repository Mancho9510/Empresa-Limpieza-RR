'use client'

import { useState, useEffect, useCallback } from 'react'
import { ShieldCheck, Plus, KeyRound, Trash2, Save, UserCog } from 'lucide-react'
import {
  fetchAdminUsuarios,
  postAdminUsuario,
  patchAdminUsuario,
  deleteAdminUsuario,
  type AdminUserAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrBadge,
  LrrSectionHeader,
  LrrModal,
  LrrConfirmModal,
  LrrTextInput,
  LrrSelect,
  LrrEmptyState,
  useToast,
} from '@/components/ui'
import styles from './usuarios.module.css'

export default function UsuariosClient({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUserAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUserAPI | null>(null)
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<AdminUserAPI | null>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'admin' | 'superadmin'>('admin')

  const { toast } = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchAdminUsuarios()
      if (res.ok) setUsers(res.data)
    } catch {
      toast('Error al cargar administradores', 'error')
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    let cancelled = false
    fetchAdminUsuarios()
      .then((res) => {
        if (!cancelled && res.ok) setUsers(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar administradores', 'error')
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
    setEmail('')
    setPassword('')
    setRole('admin')
    setModalOpen(true)
  }

  const openEdit = (u: AdminUserAPI) => {
    setEditing(u)
    setEmail(u.email)
    setPassword('')
    setRole(u.role === 'superadmin' ? 'superadmin' : 'admin')
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const res = await patchAdminUsuario({
          id: editing.id,
          role,
          ...(password.trim() ? { password: password.trim() } : {}),
        })
        if (res.ok) {
          toast('Usuario actualizado', 'success')
          setModalOpen(false)
          await loadData()
        }
      } else {
        if (password.trim().length < 10) {
          toast('La contraseña debe tener al menos 10 caracteres', 'warning')
          setSaving(false)
          return
        }
        const res = await postAdminUsuario({
          email: email.trim(),
          password: password.trim(),
          role,
        })
        if (res.ok) {
          toast('Administrador creado', 'success')
          setModalOpen(false)
          await loadData()
        }
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al guardar usuario', 'error')
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!toDelete) return
    try {
      const res = await deleteAdminUsuario(toDelete.id)
      if (res.ok) {
        toast(`Usuario ${toDelete.email} eliminado`, 'success')
        setToDelete(null)
        await loadData()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al eliminar', 'error')
    }
  }

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Usuarios y Roles"
        subtitle="Administra el equipo con acceso al panel y sus permisos"
        icon={<ShieldCheck size={20} />}
        actions={
          <LrrButton size="sm" leftIcon={<Plus size={15} />} onClick={openCreate}>
            Nuevo Administrador
          </LrrButton>
        }
      />

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : users.length === 0 ? (
        <LrrEmptyState
          icon={<UserCog size={28} />}
          title="Sin usuarios listados"
          description="Crea un administrador para delegar la gestión diaria."
        />
      ) : (
        <div className={`lrr-card ${styles.tableWrapper}`} style={{ padding: 0 }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Correo electrónico</th>
                <th>Rol</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = String(u.id) === String(currentUserId)
                const isSuper = u.role === 'superadmin'
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{u.email}</strong>
                        {isSelf && <LrrBadge variant="info">Tú</LrrBadge>}
                      </div>
                    </td>
                    <td>
                      <LrrBadge variant={isSuper ? 'success' : 'neutral'}>
                        {isSuper ? 'SuperAdmin' : 'Admin'}
                      </LrrBadge>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <LrrButton
                          size="sm"
                          variant="secondary"
                          leftIcon={<KeyRound size={13} />}
                          onClick={() => openEdit(u)}
                        >
                          Rol / Contraseña
                        </LrrButton>
                        <LrrButton
                          size="sm"
                          variant="danger"
                          disabled={isSelf}
                          leftIcon={<Trash2 size={13} />}
                          onClick={() => setToDelete(u)}
                        >
                          Eliminar
                        </LrrButton>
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
        title={editing ? 'Editar Administrador' : 'Nuevo Administrador'}
        subtitle="Los SuperAdmin pueden editar precios, costos, cupones y usuarios"
        icon={<UserCog size={18} />}
        maxWidth="480px"
        footer={
          <>
            <LrrButton variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancelar
            </LrrButton>
            <LrrButton
              type="submit"
              form="usuario-modal-form"
              size="sm"
              loading={saving}
              leftIcon={<Save size={15} />}
            >
              Guardar
            </LrrButton>
          </>
        }
      >
        <form id="usuario-modal-form" onSubmit={handleSave} className={styles.formStack}>
          <LrrTextInput
            label="Correo electrónico *"
            type="email"
            required
            disabled={Boolean(editing)}
            value={email}
            onChange={setEmail}
            placeholder="equipo@limpiezarr.com"
          />

          <LrrSelect
            label="Rol"
            searchable={false}
            value={role}
            disabled={Boolean(editing && String(editing.id) === String(currentUserId))}
            onChange={(v) => setRole(v as 'admin' | 'superadmin')}
            options={[
              { value: 'admin', label: 'Admin (Operación: pedidos, stock, clientes)' },
              { value: 'superadmin', label: 'SuperAdmin (Acceso total)' },
            ]}
          />

          <LrrTextInput
            label={editing ? 'Nueva contraseña (opcional)' : 'Contraseña * (mín. 6 caracteres)'}
            type="password"
            required={!editing}
            value={password}
            onChange={setPassword}
            placeholder="••••••••"
          />
        </form>
      </LrrModal>

      <LrrConfirmModal
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar usuario"
        message={`¿Seguro que deseas revocar el acceso a ${toDelete?.email}?`}
        confirmText="Eliminar"
        variant="danger"
      />
    </div>
  )
}
