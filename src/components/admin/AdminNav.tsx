'use client'

import { useState } from 'react'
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
  Tag,
  Star,
  ShieldCheck,
  ExternalLink,
  LogOut,
  Moon,
  Sun,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  X,
  MessageCircle,
} from 'lucide-react'
import { useTheme } from '@/components/ui/ThemeProvider'
import { postLogout, type AdminSummaryAPI } from '@/lib/store/api-client'
import { BRAND_NAME } from '@/lib/config/brand'
import styles from './AdminNav.module.css'

interface AdminNavProps {
  collapsed: boolean
  onToggleCollapse: () => void
  onOpenPalette: () => void
  summary: AdminSummaryAPI | null
}

type NavItem = {
  name: string
  shortName: string
  path: string
  icon: typeof LayoutDashboard
  badge?: number
}

export default function AdminNav({
  collapsed,
  onToggleCollapse,
  onOpenPalette,
  summary,
}: AdminNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  const [moreOpen, setMoreOpen] = useState(false)

  if (pathname === '/admin/login') return null

  const isSuperAdmin = summary?.role === 'superadmin'
  const counts = summary?.counts

  const operationRoutes: NavItem[] = [
    { name: 'Dashboard', shortName: 'Panel', path: '/admin/dashboard', icon: LayoutDashboard },
    {
      name: 'Pedidos',
      shortName: 'Pedidos',
      path: '/admin/pedidos',
      icon: Package,
      badge: counts?.pedidosPorValidarPago || 0,
    },
    {
      name: 'Inventario',
      shortName: 'Stock',
      path: '/admin/inventario',
      icon: Boxes,
      badge: counts?.stockCritico || 0,
    },
    { name: 'Clientes', shortName: 'Clientes', path: '/admin/clientes', icon: Users },
    { name: 'WhatsApp', shortName: 'WhatsApp', path: '/admin/whatsapp', icon: MessageCircle },
  ]

  const managementRoutes: NavItem[] = [
    { name: 'Rentabilidad', shortName: 'Finanzas', path: '/admin/rentabilidad', icon: TrendingUp },
    { name: 'Cupones', shortName: 'Cupones', path: '/admin/cupones', icon: Tag },
    {
      name: 'Reseñas',
      shortName: 'Reseñas',
      path: '/admin/resenas',
      icon: Star,
      badge: counts?.resenasOcultas || 0,
    },
    { name: 'Proveedores', shortName: 'Prov.', path: '/admin/proveedores', icon: Factory },
  ]

  const systemRoutes: NavItem[] = isSuperAdmin
    ? [{ name: 'Usuarios', shortName: 'Usuarios', path: '/admin/usuarios', icon: ShieldCheck }]
    : []

  const handleLogout = async () => {
    await postLogout()
    router.push('/admin/login')
  }

  const renderLink = (item: NavItem) => {
    const Icon = item.icon
    const isActive = pathname.startsWith(item.path)
    const hasBadge = (item.badge ?? 0) > 0
    return (
      <Link
        key={item.path}
        href={item.path}
        className={`${styles.sideLink} ${isActive ? styles.sideLinkActive : ''} ${
          collapsed ? styles.sideLinkCollapsed : ''
        }`}
        title={collapsed ? item.name : undefined}
      >
        <span className={styles.sideIconWrap}>
          <Icon size={18} />
          {collapsed && hasBadge && (
            <span className={`${styles.collapsedDot} tabular-nums`}>
              {item.badge! > 99 ? '99+' : item.badge}
            </span>
          )}
        </span>
        {!collapsed && (
          <>
            <span className={styles.sideLabel}>{item.name}</span>
            {hasBadge && (
              <span className={`${styles.sideBadge} tabular-nums`}>{item.badge}</span>
            )}
          </>
        )}
      </Link>
    )
  }

  const mobilePrimaryRoutes = operationRoutes.filter((r) => r.path !== '/admin/whatsapp')
  const whatsappRoute = operationRoutes.find((r) => r.path === '/admin/whatsapp')
  const moreRoutes = [
    ...(whatsappRoute ? [whatsappRoute] : []),
    ...managementRoutes,
    ...systemRoutes,
  ]
  const isMoreActive = moreRoutes.some((r) => pathname.startsWith(r.path))

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''}`}
        aria-label="Navegación administrativa"
      >
        <div className={styles.sideHeader}>
          <Link href="/admin/dashboard" className={styles.brand}>
            <Image
              src="/icons/icon-192.png"
              alt={BRAND_NAME}
              width={32}
              height={32}
              className={styles.logo}
            />
            {!collapsed && (
              <div className={styles.brandTextWrap}>
                <span className={styles.brandName}>{BRAND_NAME}</span>
                <span className={styles.brandBadge}>
                  {isSuperAdmin ? 'SuperAdmin' : 'Admin'}
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            className={styles.collapseBtn}
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <button
          type="button"
          className={`${styles.searchTrigger} ${collapsed ? styles.searchTriggerCollapsed : ''}`}
          onClick={onOpenPalette}
          title="Búsqueda rápida (Ctrl+K)"
          aria-label="Búsqueda rápida"
        >
          <Search size={15} />
          {!collapsed && (
            <>
              <span>Buscar...</span>
              <kbd className={styles.kbd}>Ctrl K</kbd>
            </>
          )}
        </button>

        <nav className={styles.sideNav}>
          <div className={styles.navGroup}>
            {!collapsed && <span className={styles.groupLabel}>Operación</span>}
            {operationRoutes.map(renderLink)}
          </div>

          <div className={styles.navGroup}>
            {!collapsed && <span className={styles.groupLabel}>Gestión</span>}
            {managementRoutes.map(renderLink)}
          </div>

          {systemRoutes.length > 0 && (
            <div className={styles.navGroup}>
              {!collapsed && <span className={styles.groupLabel}>Sistema</span>}
              {systemRoutes.map(renderLink)}
            </div>
          )}
        </nav>

        <div className={styles.sideFooter}>
          <button
            type="button"
            className={styles.footerBtn}
            onClick={toggleTheme}
            title={theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            {!collapsed && <span>{theme === 'light' ? 'Oscuro' : 'Claro'}</span>}
          </button>

          <Link href="/" className={styles.footerBtn} title="Ir a la tienda">
            <ExternalLink size={16} />
            {!collapsed && <span>Tienda</span>}
          </Link>

          <button
            type="button"
            className={`${styles.footerBtn} ${styles.logoutFooterBtn}`}
            onClick={handleLogout}
            id="btn-logout-admin"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
            {!collapsed && <span>Salir</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className={styles.mobileHeader}>
        <Link href="/admin/dashboard" className={styles.brand}>
          <Image
            src="/icons/icon-192.png"
            alt={BRAND_NAME}
            width={30}
            height={30}
            className={styles.logo}
          />
          <span className={styles.brandName}>{BRAND_NAME}</span>
          <span className={styles.brandBadge}>Admin</span>
        </Link>

        <div className={styles.mobileActions}>
          <button
            type="button"
            className={styles.iconAction}
            onClick={onOpenPalette}
            aria-label="Buscar"
          >
            <Search size={16} />
          </button>
          <button
            type="button"
            className={styles.iconAction}
            onClick={toggleTheme}
            aria-label="Cambiar tema"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
            aria-label="Cerrar sesión"
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className={styles.bottomNav} aria-label="Navegación móvil admin">
        <div className={styles.bottomGrid}>
          {mobilePrimaryRoutes.map((item) => {
            const Icon = item.icon
            const isActive = pathname.startsWith(item.path)
            const hasBadge = (item.badge ?? 0) > 0
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`${styles.bottomItem} ${isActive ? styles.bottomItemActive : ''}`}
                onClick={() => setMoreOpen(false)}
              >
                {isActive && <span className={styles.bottomIndicator} />}
                <span className={styles.bottomIconWrap}>
                  <Icon size={19} />
                  {hasBadge && (
                    <span className={`${styles.bottomBadge} tabular-nums`}>
                      {item.badge! > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                <span>{item.shortName}</span>
              </Link>
            )
          })}

          <button
            type="button"
            className={`${styles.bottomItem} ${isMoreActive || moreOpen ? styles.bottomItemActive : ''}`}
            onClick={() => setMoreOpen((prev) => !prev)}
          >
            {isMoreActive && <span className={styles.bottomIndicator} />}
            <MoreHorizontal size={19} />
            <span>Más</span>
          </button>
        </div>
      </nav>

      {/* Mobile "Más" Drawer */}
      {moreOpen && (
        <div className={styles.moreOverlay} onClick={() => setMoreOpen(false)}>
          <div className={styles.moreSheet} onClick={(e) => e.stopPropagation()}>
            <div className={styles.moreHeader}>
              <strong>Más herramientas</strong>
              <button
                type="button"
                className={styles.iconAction}
                onClick={() => setMoreOpen(false)}
                aria-label="Cerrar menú"
              >
                <X size={16} />
              </button>
            </div>
            <div className={styles.moreGrid}>
              {moreRoutes.map((item) => {
                const Icon = item.icon
                const isActive = pathname.startsWith(item.path)
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`${styles.moreItem} ${isActive ? styles.moreItemActive : ''}`}
                    onClick={() => setMoreOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{item.name}</span>
                    {(item.badge ?? 0) > 0 && (
                      <span className={`${styles.sideBadge} tabular-nums`}>{item.badge}</span>
                    )}
                  </Link>
                )
              })}
              <Link
                href="/"
                className={styles.moreItem}
                onClick={() => setMoreOpen(false)}
              >
                <ExternalLink size={18} />
                <span>Ver tienda</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
