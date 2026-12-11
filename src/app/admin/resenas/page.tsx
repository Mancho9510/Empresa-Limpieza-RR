import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import ResenasClient from './ResenasClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Moderación de Reseñas',
}

export default async function AdminResenasPage() {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')

  return <ResenasClient />
}
