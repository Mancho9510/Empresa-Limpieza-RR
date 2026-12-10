'use client'

import { useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { ThemeProvider } from '@/components/ui/ThemeProvider'
import { CartProvider } from '@/lib/store/cart-store'
import { ToastProvider } from '@/components/ui/Toast'
import Nav from '@/components/ui/Nav'
import Footer from '@/components/ui/Footer'
import Cart from '@/components/store/Cart'
import Checkout from '@/components/store/Checkout'
import ReviewButton from '@/components/ui/ReviewButton'
import PWAInstallPrompt from '@/components/ui/PWAInstallPrompt'
import UTMTracker from '@/components/ui/UTMTracker'

/**
 * ClientShell — wraps the app with providers.
 * On `/admin/*` routes, omits storefront chrome (Nav, Footer, Cart, FAB).
 */
export default function ClientShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isAdminRoute = pathname?.startsWith('/admin')

  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const handleOpenCheckout = () => {
    setCartOpen(false)
    setCheckoutOpen(true)
  }

  return (
    <ThemeProvider>
      <CartProvider>
        <ToastProvider>
          {isAdminRoute ? (
            children
          ) : (
            <>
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

              <ReviewButton />
              <PWAInstallPrompt />
            </>
          )}
          <UTMTracker />
        </ToastProvider>
      </CartProvider>
    </ThemeProvider>
  )
}
