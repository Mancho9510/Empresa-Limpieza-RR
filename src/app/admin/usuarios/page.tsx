import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import UsuariosClient from './UsuariosClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Usuarios y Roles',
}

export default async function AdminUsuariosPage() {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')
  if (session.role !== 'superadmin') redirect('/admin/dashboard')

  return <UsuariosClient currentUserId={session.userId} />
}
