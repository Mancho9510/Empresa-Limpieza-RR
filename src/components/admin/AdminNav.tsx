'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  Users,
  TrendingUp,
  Factory,
  Boxes,
  ExternalLink,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react'
import { useTheme } from '@/components/ui/ThemeProvider'
import { postLogout } from '@/lib/store/api-client'
import { BRAND_NAME } from '@/lib/config/brand'
import styles from './AdminNav.module.css'

const ADMIN_ROUTES = [
  { name: 'Dashboard', shortName: 'Panel', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Pedidos', shortName: 'Pedidos', path: '/admin/pedidos', icon: Package },
  { name: 'Inventario', shortName: 'Stock', path: '/admin/inventario', icon: Boxes },
  { name: 'Clientes', shortName: 'Clientes', path: '/admin/clientes', icon: Users },
  { name: 'Rentabilidad', shortName: 'Finanzas', path: '/admin/rentabilidad', icon: TrendingUp },
  { name: 'Proveedores', shortName: 'Prov.', path: '/admin/proveedores', icon: Factory },
] as const

export default function AdminNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()

  if (pathname === '/admin/login') return null

  const handleLogout = async () => {
    await postLogout()
    router.push('/admin/login')
  }

  return (
    <>
      <header className={styles.navbar}>
        <Link href="/admin/dashboard" className={styles.brand}>
          <Image src="/icons/icon-192.png" alt={BRAND_NAME} width={30} height={30} className={styles.logo} />
          <span>{BRAND_NAME}</span>
          <span className={styles.brandBadge}>Admin</span>
        </Link>

        <nav className={styles.links} aria-label="Navegación administrativa">
          {ADMIN_ROUTES.map((item) => {
            const Icon = item.icon
            const isActive = pathname.startsWith(item.path)
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`${styles.link} ${isActive ? styles.active : ''}`}
              >
                <Icon size={15} />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconAction}
            onClick={toggleTheme}
            aria-label="Cambiar tema"
            title={theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <Link
            href="/"
            className={styles.iconAction}
            title="Ir a la tienda"
            aria-label="Ir a la tienda"
          >
            <ExternalLink size={16} />
          </Link>

          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
            id="btn-logout-admin"
            title="Cerrar sesión"
          >
            <LogOut size={14} />
            <span>Salir</span>
          </button>
        </div>
      </header>

      <nav className={styles.bottomNav} aria-label="Navegación móvil admin">
        <div className={styles.bottomGrid}>
          {ADMIN_ROUTES.map((item) => {
            const Icon = item.icon
            const isActive = pathname.startsWith(item.path)
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`${styles.bottomItem} ${isActive ? styles.bottomItemActive : ''}`}
              >
                {isActive && <span className={styles.bottomIndicator} />}
                <Icon size={19} />
                <span>{item.shortName}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
