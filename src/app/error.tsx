'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'
import { AlertTriangle, RotateCcw, Home, Mail } from 'lucide-react'
import { LrrBadge, LrrButton, LrrCard, LrrLinkButton, WhatsAppIcon } from '@/components/ui'
import {
  BRAND_NAME,
  PUBLIC_SUPPORT_EMAIL,
  WA_ENABLED,
  WA_NUMBER,
  buildWhatsAppUrl,
} from '@/lib/config/brand'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  const waMessage = error.digest
    ? `Hola ${BRAND_NAME}, ocurrió un error en la tienda (Ref: ${error.digest}). ¿Me pueden ayudar?`
    : `Hola ${BRAND_NAME}, ocurrió un error inesperado en la tienda. ¿Me pueden ayudar?`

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
            background: 'var(--badge-danger-bg)',
            border: '1px solid var(--badge-danger-border)',
            color: 'var(--badge-danger-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AlertTriangle size={30} />
        </div>

        <LrrBadge variant="danger">Error inesperado</LrrBadge>

        <h1 style={{ fontSize: 'var(--text-2xl)', color: 'var(--text-primary)' }}>
          Algo salió mal al cargar esta sección
        </h1>

        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', maxWidth: '40ch' }}>
          Ya registramos el problema para revisarlo. Puedes intentar nuevamente o contactarnos si necesitas ayuda con tu pedido.
        </p>

        {error.digest && (
          <p
            className="tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-tertiary)',
            }}
          >
            Referencia: {error.digest}
          </p>
        )}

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
          <LrrButton onClick={reset} leftIcon={<RotateCcw size={16} />}>
            Reintentar
          </LrrButton>

          <LrrLinkButton href="/" variant="secondary" leftIcon={<Home size={16} />}>
            Volver al inicio
          </LrrLinkButton>

          {WA_ENABLED ? (
            <LrrLinkButton
              href={buildWhatsAppUrl(WA_NUMBER, waMessage)}
              external
              variant="whatsapp"
              leftIcon={<WhatsAppIcon size={16} />}
            >
              Soporte WhatsApp
            </LrrLinkButton>
          ) : (
            <LrrLinkButton
              href={`mailto:${PUBLIC_SUPPORT_EMAIL}?subject=${encodeURIComponent(`Error en ${BRAND_NAME}${error.digest ? ` (${error.digest})` : ''}`)}`}
              variant="secondary"
              leftIcon={<Mail size={16} />}
            >
              Soporte por correo
            </LrrLinkButton>
          )}
        </div>
      </LrrCard>
    </main>
  )
}
