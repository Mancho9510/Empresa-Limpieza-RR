import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import AdminPedidosClient from './PedidosClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Gestor de Pedidos',
}

interface AdminPedidosPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AdminPedidosPage({ searchParams }: AdminPedidosPageProps) {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')

  const params = await searchParams
  const initialQuery = typeof params.q === 'string' ? params.q : ''
  const initialPago = typeof params.pago === 'string' ? params.pago : ''
  const openPosInitially = params.pos === '1'
  const initialClientPhone = typeof params.cliente === 'string' ? params.cliente : ''

  return (
    <AdminPedidosClient
      initialQuery={initialQuery}
      initialPago={initialPago}
      openPosInitially={openPosInitially}
      initialClientPhone={initialClientPhone}
    />
  )
}
