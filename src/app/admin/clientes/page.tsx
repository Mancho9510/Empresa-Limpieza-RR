import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import AdminClientesClient from './ClientesClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Directorio de Clientes',
}

interface AdminClientesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AdminClientesPage({ searchParams }: AdminClientesPageProps) {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')

  const params = await searchParams
  const initialSearch = typeof params.q === 'string' ? params.q : ''

  return <AdminClientesClient initialSearch={initialSearch} />
}
