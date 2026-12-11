'use client'

import { useState, type ReactNode, type CSSProperties } from 'react'
import { usePathname } from 'next/navigation'
import { ThemeProvider } from '@/components/ui/ThemeProvider'
import { CartProvider, useCart } from '@/lib/store/cart-store'
import { ToastProvider } from '@/components/ui/Toast'
import Nav from '@/components/ui/Nav'
import Footer from '@/components/ui/Footer'
import Cart from '@/components/store/Cart'
import Checkout from '@/components/store/Checkout'
import MobileCartBar from '@/components/store/MobileCartBar'
import ReviewButton from '@/components/ui/ReviewButton'
import PWAInstallPrompt from '@/components/ui/PWAInstallPrompt'
import UTMTracker from '@/components/ui/UTMTracker'

function StorefrontChrome({ children }: { children: ReactNode }) {
  const { totalItems } = useCart()
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const handleOpenCheckout = () => {
    setCartOpen(false)
    setCheckoutOpen(true)
  }

  const showMobileBar = totalItems > 0 && !cartOpen && !checkoutOpen
  const shellStyle = {
    '--mobile-fab-bottom': showMobileBar ? '86px' : '16px',
  } as CSSProperties

  return (
    <div style={shellStyle}>
      <Nav onCartOpen={() => setCartOpen(true)} />
      <main style={{ paddingTop: '72px', minHeight: '100vh' }}>
        {children}
      </main>
      <Footer />

      <Cart
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={handleOpenCheckout}
      />

      <Checkout
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
      />

      <MobileCartBar
        onOpenCart={() => setCartOpen(true)}
        hidden={cartOpen || checkoutOpen}
      />

      <ReviewButton />
      <PWAInstallPrompt />
    </div>
  )
}

/**
 * ClientShell — wraps the app with providers.
 * On `/admin/*` routes, omits storefront chrome (Nav, Footer, Cart, FAB).
 */
export default function ClientShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isAdminRoute = pathname?.startsWith('/admin')

  return (
    <ThemeProvider>
      <CartProvider>
        <ToastProvider>
          {isAdminRoute ? (
            children
          ) : (
            <StorefrontChrome>{children}</StorefrontChrome>
          )}
          <UTMTracker />
        </ToastProvider>
      </CartProvider>
    </ThemeProvider>
  )
}
