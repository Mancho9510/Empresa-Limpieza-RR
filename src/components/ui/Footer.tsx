import Link from 'next/link'
import Image from 'next/image'
import { Clock, MapPin, Truck } from 'lucide-react'
import {
  BRAND_NAME,
  WA_NUMBER,
  buildWhatsAppUrl,
  formatWhatsAppDisplay,
} from '@/lib/config/brand'
import styles from './Footer.module.css'
import WhatsAppIcon from './WhatsAppIcon'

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
            <a
              href={buildWhatsAppUrl(WA_NUMBER)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm"
              style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
            >
              <WhatsAppIcon size={16} /> Pedir por WhatsApp
            </a>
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
            <a
              href={buildWhatsAppUrl(WA_NUMBER)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.footerLink} ${styles.waLink}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <WhatsAppIcon size={14} /> {formatWhatsAppDisplay(WA_NUMBER)}
            </a>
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
