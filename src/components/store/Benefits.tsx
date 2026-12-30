import { Droplets, Award, Zap, Leaf } from 'lucide-react'
import { LrrCard } from '@/components/ui'
import styles from './Benefits.module.css'

const benefits = [
  {
    icon: Droplets,
    title: 'Fórmulas concentradas',
    desc: 'Alta concentración de activos limpiadores para mayor poder de limpieza con menos producto. Rinden más y cuidan tu bolsillo.',
    tag: 'Hasta 3x más rendimiento',
  },
  {
    icon: Award,
    title: 'Materias primas de calidad',
    desc: 'Trabajamos exclusivamente con insumos certificados de alto estándar, sin rellenos innecesarios.',
    tag: 'Calidad certificada',
  },
  {
    icon: Zap,
    title: 'Eficiencia garantizada',
    desc: 'Cada fórmula actúa desde la primera aplicación. Menos esfuerzo y resultados impecables en cada superficie.',
    tag: 'Resultados comprobados',
  },
  {
    icon: Leaf,
    title: 'Eco-amigables',
    desc: 'Un producto concentrado reduce envases y desperdicio, generando menor impacto ambiental en tu hogar.',
    tag: 'Impacto positivo',
  },
]

export default function Benefits() {
  return (
    <section className={styles.section} id="beneficios">
      <div className="container">
        <h2 className="section-title" style={{ textAlign: 'center', justifyContent: 'center' }}>
          ¿Por qué somos <span className="gradient-text">Premium?</span>
        </h2>
        <p className="section-subtitle" style={{ textAlign: 'center' }}>
          Cada producto está diseñado para ofrecer resultados excepcionales
        </p>
        <div className={styles.grid}>
          {benefits.map((b, i) => {
            const Icon = b.icon
            return (
              <LrrCard
                key={i}
                interactive
                padding="0"
                className={styles.card}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: 'var(--brand-gradient-subtle)',
                    border: '1px solid var(--border-default)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary)',
                    marginBottom: '10px',
                  }}
                >
                  <Icon size={24} />
                </div>
                <h3 className={styles.cardTitle}>{b.title}</h3>
                <p className={styles.cardDesc}>{b.desc}</p>
                {b.tag && <span className={styles.cardTag}>{b.tag}</span>}
              </LrrCard>
            )
          })}
        </div>
      </div>
    </section>
  )
}
