import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import CuponesClient from './CuponesClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Cupones y Descuentos',
}

export default async function AdminCuponesPage() {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')

  return <CuponesClient role={session.role} />
}
