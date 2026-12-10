'use client'

import { useRouter } from 'next/navigation'
import { ShoppingBag, ArrowLeft } from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import { LrrButton, LrrEmptyState, LrrSectionHeader } from '@/components/ui'
import CheckoutForm from '@/components/store/CheckoutForm'

export default function CheckoutPage() {
  const { items } = useCart()
  const router = useRouter()

  return (
    <div style={{ padding: 'var(--space-2xl) 0 var(--space-4xl)', minHeight: '80vh' }}>
      <div className="container" style={{ maxWidth: '760px' }}>
        <LrrSectionHeader
          title="Finalizar Compra"
          subtitle="Completa tus datos de entrega y confirma tu pedido."
          icon={<ShoppingBag size={20} />}
          actions={
            <LrrButton
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft size={15} />}
              onClick={() => router.push('/')}
            >
              Seguir comprando
            </LrrButton>
          }
        />

        {items.length === 0 ? (
          <LrrEmptyState
            icon={<ShoppingBag size={28} />}
            title="Tu carrito está vacío"
            description="Agrega productos desde la tienda antes de completar tu pedido."
            action={
              <LrrButton onClick={() => router.push('/#productos')}>
                Explorar catálogo
              </LrrButton>
            }
          />
        ) : (
          <CheckoutForm layout="page" />
        )}
      </div>
    </div>
  )
}
