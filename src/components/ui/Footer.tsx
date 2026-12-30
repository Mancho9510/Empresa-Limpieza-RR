import Link from 'next/link'
import Image from 'next/image'
import { Clock, Mail, MapPin, Truck } from 'lucide-react'
import {
  BRAND_NAME,
  PUBLIC_SUPPORT_EMAIL,
  WA_ENABLED,
  WA_NUMBER,
  buildWhatsAppUrl,
  formatWhatsAppDisplay,
} from '@/lib/config/brand'
import { LrrLinkButton, WhatsAppIcon } from '@/components/ui'
import styles from './Footer.module.css'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <div className={styles.logo}>
              <Image
                src="/assets/icons/icon-192.png"
                alt={BRAND_NAME}
                width={40}
                height={40}
                style={{
                  borderRadius: '50%',
                  filter: 'drop-shadow(0 2px 8px rgba(13,148,136,0.3))',
                }}
              />
              <span className={styles.logoText}>{BRAND_NAME}</span>
            </div>
            <p className={styles.tagline}>
              Productos de aseo premium para tu hogar y negocio. Calidad profesional, precios accesibles.
            </p>
            {WA_ENABLED ? (
              <LrrLinkButton
                href={buildWhatsAppUrl(WA_NUMBER)}
                external
                variant="whatsapp"
                size="sm"
                leftIcon={<WhatsAppIcon size={16} />}
                style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
              >
                Pedir por WhatsApp
              </LrrLinkButton>
            ) : (
              <LrrLinkButton
                href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}
                variant="primary"
                size="sm"
                leftIcon={<Mail size={16} />}
                style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
              >
                Contactar por correo
              </LrrLinkButton>
            )}
          </div>

          <div className={styles.col}>
            <h3 className={styles.colTitle}>Navegación</h3>
            <Link href="/" className={styles.footerLink}>Inicio</Link>
            <Link href="/#productos" className={styles.footerLink}>Catálogo</Link>
            <Link href="/#beneficios" className={styles.footerLink}>¿Por qué Premium?</Link>
            <Link href="/#resenas" className={styles.footerLink}>Reseñas</Link>
            <Link href="/#contacto" className={styles.footerLink}>Contáctanos</Link>
          </div>

          <div className={styles.col}>
            <h3 className={styles.colTitle}>Mi Cuenta</h3>
            <Link href="/pedidos" className={styles.footerLink}>Mis pedidos</Link>
            <Link href="/pedidos" className={styles.footerLink}>Rastrear pedido</Link>
            <Link href="/checkout" className={styles.footerLink}>Finalizar compra</Link>
            <Link href="/admin" className={styles.footerLink}>Panel de Admin</Link>
          </div>

          <div className={styles.col}>
            <h3 className={styles.colTitle}>Contacto</h3>
            {WA_ENABLED ? (
              <a
                href={buildWhatsAppUrl(WA_NUMBER)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.footerLink} ${styles.waLink}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <WhatsAppIcon size={14} /> {formatWhatsAppDisplay(WA_NUMBER)}
              </a>
            ) : (
              <a
                href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}
                className={styles.footerLink}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Mail size={14} /> {PUBLIC_SUPPORT_EMAIL}
              </a>
            )}
            <span className={styles.footerLink} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={14} /> Lun–Sáb · 8 am – 6 pm
            </span>
            <span
              className={styles.footerLink}
              style={{
                marginTop: '0.75rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <MapPin size={14} color="var(--color-primary)" /> Bogotá, Colombia
            </span>
            <span className={styles.footerLink} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Truck size={14} /> Envíos en toda la ciudad
            </span>
          </div>
        </div>

        <div className={styles.bottom}>
          <p>© {year} {BRAND_NAME}. Todos los derechos reservados.</p>
          <p className={styles.tech}>Bogotá, Colombia</p>
        </div>
      </div>
    </footer>
  )
}
