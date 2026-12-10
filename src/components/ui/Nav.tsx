'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Moon, Sun, ShoppingCart } from 'lucide-react'
import { useTheme } from '@/components/ui/ThemeProvider'
import { useCart } from '@/lib/store/cart-store'
import { BRAND_NAME, WA_NUMBER, buildWhatsAppUrl } from '@/lib/config/brand'
import styles from './Nav.module.css'
import WhatsAppIcon from './WhatsAppIcon'

export default function Nav({ onCartOpen }: { onCartOpen: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const { totalItems } = useCart()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`} id="main-nav">
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.logo} id="nav-logo">
          <Image
            src="/assets/icons/icon-192.png"
            alt={BRAND_NAME}
            width={36}
            height={36}
            className={styles.logoImg}
            priority
          />
          <span className={styles.logoText}>{BRAND_NAME}</span>
          <span className={styles.logoBadge}>Premium</span>
        </Link>

        <div className={`${styles.links} ${menuOpen ? styles.linksOpen : ''}`}>
          <Link href="/" className={styles.link} onClick={() => setMenuOpen(false)}>
            Inicio
          </Link>
          <Link href="/#productos" className={styles.link} onClick={() => setMenuOpen(false)}>
            Productos
          </Link>
          <Link href="/#beneficios" className={styles.link} onClick={() => setMenuOpen(false)}>
            Beneficios
          </Link>
          <Link href="/#resenas" className={styles.link} onClick={() => setMenuOpen(false)}>
            Reseñas
          </Link>
          <Link href="/#contacto" className={styles.link} onClick={() => setMenuOpen(false)}>
            Contacto
          </Link>
          <Link href="/pedidos" className={styles.link} onClick={() => setMenuOpen(false)}>
            Mis Pedidos
          </Link>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggleTheme}
            aria-label="Cambiar tema"
            id="theme-toggle"
            title={theme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {WA_NUMBER && (
            <a
              href={buildWhatsAppUrl(WA_NUMBER)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.iconBtn} ${styles.waBtn}`}
              aria-label="WhatsApp"
              id="nav-whatsapp"
              style={{ color: 'var(--color-primary)' }}
            >
              <WhatsAppIcon size={18} />
            </a>
          )}

          <button
            type="button"
            className={styles.cartBtn}
            onClick={onCartOpen}
            aria-label="Ver carrito"
            id="nav-cart"
          >
            <ShoppingCart size={19} />
            {totalItems > 0 && (
              <span className={`${styles.cartBadge} tabular-nums`}>{totalItems}</span>
            )}
          </button>

          <button
            type="button"
            className={`${styles.hamburger} ${menuOpen ? styles.hamburgerOpen : ''}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Abrir menú"
            id="nav-hamburger"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className={styles.mobileOverlay} onClick={() => setMenuOpen(false)} />
      )}
    </nav>
  )
}
