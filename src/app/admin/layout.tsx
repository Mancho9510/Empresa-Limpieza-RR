import type { ReactNode } from 'react'
import AdminShell from '@/components/admin/AdminShell'

/**
 * Admin Layout — Server Component.
 * La verificación de sesión se realiza en cada sub-página protegida.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
