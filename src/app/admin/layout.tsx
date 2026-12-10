import type { ReactNode } from 'react'
import styles from './admin.module.css'
import AdminNav from '@/components/admin/AdminNav'

/**
 * Admin Layout — Server Component.
 * La verificación de sesión se realiza en cada sub-página protegida.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.adminContainer}>
      <AdminNav />
      {children}
    </div>
  )
}
