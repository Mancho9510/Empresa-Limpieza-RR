import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import AdminInventarioClient from './InventarioClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Inventario y Catálogo',
}

interface AdminInventarioPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AdminInventarioPage({ searchParams }: AdminInventarioPageProps) {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')

  const params = await searchParams
  const initialFilter =
    params.filter === 'low' || params.filter === 'out' ? params.filter : 'all'
  const initialSearch = typeof params.q === 'string' ? params.q : ''

  return (
    <AdminInventarioClient
      role={session.role}
      initialFilter={initialFilter}
      initialSearch={initialSearch}
    />
  )
}
