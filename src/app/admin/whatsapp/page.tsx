import { validateAdminSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import WhatsAppClient from './WhatsAppClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Centro WhatsApp Empresarial',
}

export default async function AdminWhatsAppPage() {
  const session = await validateAdminSession()
  if (!session) redirect('/admin/login')

  return <WhatsAppClient />
}
