'use client'

import { useState, useEffect, useCallback, useSyncExternalStore, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import AdminNav from './AdminNav'
import AdminCommandPalette from './AdminCommandPalette'
import { fetchAdminSummary, type AdminSummaryAPI } from '@/lib/store/api-client'
import styles from '@/app/admin/admin.module.css'

const COLLAPSE_KEY = 'lrr_admin_sidebar_collapsed'
let collapseListeners: Array<() => void> = []
let collapsedState = false

function getCollapsedSnapshot() {
  return collapsedState
}

function getCollapsedServerSnapshot() {
  return false
}

function subscribeCollapsed(listener: () => void) {
  collapseListeners.push(listener)
  return () => {
    collapseListeners = collapseListeners.filter((l) => l !== listener)
  }
}

function toggleCollapsedStore() {
  collapsedState = !collapsedState
  for (const l of collapseListeners) l()
  try {
    localStorage.setItem(COLLAPSE_KEY, collapsedState ? '1' : '0')
  } catch {
    /* ignore */
  }
}

if (typeof window !== 'undefined') {
  try {
    collapsedState = localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    /* ignore */
  }
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isLogin = pathname === '/admin/login'
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    getCollapsedSnapshot,
    getCollapsedServerSnapshot
  )
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [summary, setSummary] = useState<AdminSummaryAPI | null>(null)

  const loadSummary = useCallback(async () => {
    if (isLogin) return
    try {
      const res = await fetchAdminSummary()
      if (res.ok) setSummary(res.data)
    } catch {
      /* ignore if session expired */
    }
  }, [isLogin])

  useEffect(() => {
    if (isLogin) return
    let cancelled = false
    fetchAdminSummary()
      .then((res) => {
        if (!cancelled && res.ok) setSummary(res.data)
      })
      .catch(() => {})

    const handleRefresh = () => {
      loadSummary()
    }
    window.addEventListener('lrr-admin-refresh', handleRefresh)
    return () => {
      cancelled = true
      window.removeEventListener('lrr-admin-refresh', handleRefresh)
    }
  }, [isLogin, pathname, loadSummary])

  useEffect(() => {
    if (isLogin) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isLogin])

  if (isLogin) {
    return <div className={styles.adminContainer}>{children}</div>
  }

  return (
    <div className={styles.adminContainer}>
      <AdminNav
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsedStore}
        onOpenPalette={() => setPaletteOpen(true)}
        summary={summary}
      />
      <div className={`${styles.adminMain} ${collapsed ? styles.adminMainCollapsed : ''}`}>
        {children}
      </div>
      <AdminCommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        role={summary?.role}
      />
    </div>
  )
}
