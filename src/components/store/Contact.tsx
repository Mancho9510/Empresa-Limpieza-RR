import { Clock, Smartphone } from 'lucide-react'
import { WA_NUMBER, buildWhatsAppUrl } from '@/lib/config/brand'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'

export default function Contact() {
  return (
    <section id="contacto" style={{ padding: 'var(--space-3xl) 0', background: 'var(--bg-secondary)' }}>
      <div className="container" style={{ textAlign: 'center' }}>
        <h2 className="section-title" style={{ justifyContent: 'center' }}>
          ¿Tienes preguntas? <span className="gradient-text">Estamos aquí</span>
        </h2>
        <p className="section-subtitle">Escríbenos o llámanos, con gusto te asesoramos</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 340px))',
            gap: 'var(--space-lg)',
            justifyContent: 'center',
            marginTop: 'var(--space-2xl)',
          }}
        >
          <div className="lrr-card lrr-card-interactive" style={{ padding: 'var(--space-xl)', textAlign: 'center' }}>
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
          </div>

          <div className="lrr-card lrr-card-interactive" style={{ padding: 'var(--space-xl)', textAlign: 'center' }}>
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
              <Smartphone size={22} />
            </div>
            <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-xs)' }}>
              Ventas y Asesoría
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 'var(--space-md)' }}>
              Escríbenos por WhatsApp para que un asesor te ayude con tu pedido.
            </p>
            <a
              href={buildWhatsAppUrl(WA_NUMBER)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ width: '100%' }}
            >
              <WhatsAppIcon size={17} /> Chat en WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
