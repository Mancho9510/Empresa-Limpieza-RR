'use client'

import { Star, ShieldCheck } from 'lucide-react'
import { LrrCard } from '@/components/ui'
import styles from './Reviews.module.css'
import type { CalificacionAPI } from '@/lib/store/api-client'

const FALLBACK_RESENAS: CalificacionAPI[] = [
  {
    id: 1,
    telefono: '300',
    estrellas: 5,
    comentario: 'Excelentes productos, el eliminador de olores es increíble. Mi casa siempre huele fresco.',
    created_at: '',
  },
  {
    id: 2,
    telefono: '312',
    estrellas: 5,
    comentario: 'El desengrasante es lo mejor que he probado, limpia todo en segundos. Muy recomendado.',
    created_at: '',
  },
  {
    id: 3,
    telefono: '320',
    estrellas: 5,
    comentario: 'Pedí por primera vez y quedé encantada. Llegó rápido y los productos son de excelente calidad.',
    created_at: '',
  },
  {
    id: 4,
    telefono: '314',
    estrellas: 5,
    comentario: 'El multiusos funciona genial en cocina y baño. Definitivamente volvería a comprar.',
    created_at: '',
  },
  {
    id: 5,
    telefono: '321',
    estrellas: 5,
    comentario: 'Las fragancias duran muchísimo. Mi favorito es el de lavanda, deja todo impecable.',
    created_at: '',
  },
  {
    id: 6,
    telefono: '318',
    estrellas: 5,
    comentario: 'Atención excelente, precios justos y entrega puntual. 100% recomendado para el hogar.',
    created_at: '',
  },
]

export default function Reviews({ resenas }: { resenas: CalificacionAPI[] }) {
  const displayResenas = resenas && resenas.length > 0 ? resenas : FALLBACK_RESENAS

  return (
    <section className={styles.section} id="resenas">
      <div className="container">
        <h2 className="section-title" style={{ textAlign: 'center', justifyContent: 'center' }}>
          Lo que dicen nuestros clientes
        </h2>
        <p className="section-subtitle" style={{ textAlign: 'center', marginBottom: 'var(--space-3xl)' }}>
          Cientos de hogares en Bogotá confían en Limpieza RR
        </p>

        <div className={styles.scrollContainer}>
          <div className={styles.track}>
            {[...displayResenas, ...displayResenas].map((r, i) => (
              <LrrCard key={i} className={styles.card} padding="0">
                <div className={styles.stars} style={{ display: 'flex', gap: '4px' }}>
                  {Array.from({ length: r.estrellas || 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      size={16}
                      fill="var(--color-amber)"
                      color="var(--color-amber)"
                    />
                  ))}
                </div>
                <p className={styles.comment}>&ldquo;{r.comentario}&rdquo;</p>
                <div className={styles.footer}>
                  <div className={styles.avatar}>
                    <ShieldCheck size={18} />
                  </div>
                  <div className={styles.info}>
                    <strong>Cliente Verificado</strong>
                    <span>{r.telefono ? `Termina en ${r.telefono.slice(-4)}` : 'Bogotá, CO'}</span>
                  </div>
                </div>
              </LrrCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
