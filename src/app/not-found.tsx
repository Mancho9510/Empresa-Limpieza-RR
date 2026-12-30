import { Compass, Mail, ShoppingBag, PackageSearch } from 'lucide-react'
import { LrrBadge, LrrCard, LrrLinkButton, WhatsAppIcon } from '@/components/ui'
import {
  BRAND_NAME,
  PUBLIC_SUPPORT_EMAIL,
  WA_ENABLED,
  WA_NUMBER,
  buildWhatsAppUrl,
} from '@/lib/config/brand'

export default function NotFound() {
  const waMessage = `Hola ${BRAND_NAME}, llegué a un enlace que no existe en la tienda. ¿Me ayudan a encontrar un producto?`

  return (
    <main
      className="container"
      style={{
        minHeight: '72vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 16px',
      }}
    >
      <LrrCard
        padding="36px 28px"
        style={{
          width: '100%',
          maxWidth: '520px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            background: 'var(--badge-primary-bg)',
            border: '1px solid var(--badge-primary-border)',
            color: 'var(--badge-primary-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Compass size={30} />
        </div>

        <LrrBadge variant="primary">Error 404</LrrBadge>

        <h1 style={{ fontSize: 'var(--text-2xl)', color: 'var(--text-primary)' }}>
          Página no encontrada
        </h1>

        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', maxWidth: '40ch' }}>
          El enlace que abriste no está disponible o cambió de dirección. Regresa al catálogo de {BRAND_NAME} para seguir explorando.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            justifyContent: 'center',
            width: '100%',
            marginTop: '8px',
          }}
        >
          <LrrLinkButton href="/#productos" leftIcon={<ShoppingBag size={16} />}>
            Ver catálogo
          </LrrLinkButton>

          <LrrLinkButton href="/pedidos" variant="secondary" leftIcon={<PackageSearch size={16} />}>
            Rastrear pedido
          </LrrLinkButton>

          {WA_ENABLED ? (
            <LrrLinkButton
              href={buildWhatsAppUrl(WA_NUMBER, waMessage)}
              external
              variant="whatsapp"
              leftIcon={<WhatsAppIcon size={16} />}
            >
              WhatsApp
            </LrrLinkButton>
          ) : (
            <LrrLinkButton
              href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}
              variant="secondary"
              leftIcon={<Mail size={16} />}
            >
              Correo
            </LrrLinkButton>
          )}
        </div>
      </LrrCard>
    </main>
  )
}
