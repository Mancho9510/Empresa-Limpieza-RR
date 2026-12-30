import { Clock, Mail, Smartphone, Info } from 'lucide-react'
import {
  PUBLIC_SUPPORT_EMAIL,
  WA_ENABLED,
  WA_NUMBER,
  buildWhatsAppUrl,
} from '@/lib/config/brand'
import { LrrAlert, LrrCard, LrrLinkButton, WhatsAppIcon } from '@/components/ui'

export default function Contact() {
  return (
    <section id="contacto" style={{ padding: 'var(--space-3xl) 0', background: 'var(--bg-secondary)' }}>
      <div className="container" style={{ textAlign: 'center' }}>
        <h2 className="section-title" style={{ justifyContent: 'center' }}>
          ¿Tienes preguntas? <span className="gradient-text">Estamos aquí</span>
        </h2>
        <p className="section-subtitle">Escríbenos y con gusto te asesoramos</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 340px))',
            gap: 'var(--space-lg)',
            justifyContent: 'center',
            marginTop: 'var(--space-2xl)',
          }}
        >
          <LrrCard interactive padding="var(--space-xl)" style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'var(--brand-gradient-subtle)',
                border: '1px solid var(--border-default)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-primary)',
                marginBottom: '12px',
              }}
            >
              <Clock size={22} />
            </div>
            <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-xs)' }}>
              Horarios de Atención
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Lunes a Viernes<br />8:00 AM - 6:00 PM
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 'var(--space-xs)' }}>
              Sábados<br />8:00 AM - 2:00 PM
            </p>
          </LrrCard>

          <LrrCard interactive padding="var(--space-xl)" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'var(--brand-gradient-subtle)',
                border: '1px solid var(--border-default)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-primary)',
              }}
            >
              {WA_ENABLED ? <Smartphone size={22} /> : <Mail size={22} />}
            </div>
            <h3 style={{ fontSize: 'var(--text-lg)' }}>
              Ventas y Asesoría
            </h3>
            {WA_ENABLED ? (
              <>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Escríbenos por WhatsApp para que un asesor te ayude con tu pedido.
                </p>
                <LrrLinkButton
                  href={buildWhatsAppUrl(WA_NUMBER)}
                  external
                  variant="whatsapp"
                  fullWidth
                  leftIcon={<WhatsAppIcon size={17} />}
                >
                  Chat en WhatsApp
                </LrrLinkButton>
              </>
            ) : (
              <>
                <LrrAlert variant="info" icon={<Info size={16} />} style={{ width: '100%' }}>
                  Estamos migrando nuestra línea de WhatsApp a una cuenta oficial. Mientras tanto, escríbenos por correo.
                </LrrAlert>
                <LrrLinkButton
                  href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}
                  variant="primary"
                  fullWidth
                  leftIcon={<Mail size={17} />}
                >
                  Escribir por correo
                </LrrLinkButton>
              </>
            )}
          </LrrCard>
        </div>
      </div>
    </section>
  )
}
