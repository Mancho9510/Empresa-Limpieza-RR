'use client'

import { useState } from 'react'
import { Star, MessageSquarePlus, CheckCircle2, Send } from 'lucide-react'
import {
  LrrButton,
  LrrModal,
  LrrTextArea,
  LrrTextInput,
  useToast,
} from '@/components/ui'
import styles from './ReviewButton.module.css'

export default function ReviewButton() {
  const [open, setOpen] = useState(false)
  const [estrellas, setEstrellas] = useState(5)
  const [comentario, setComentario] = useState('')
  const [telefono, setTelefono] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/resenas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estrellas, comentario, telefono }),
      })
      const data = await res.json()
      if (data.ok) {
        setSent(true)
        toast('¡Gracias por tu reseña!', 'success')
        setTimeout(() => {
          setOpen(false)
          setSent(false)
          setComentario('')
          setTelefono('')
          setEstrellas(5)
        }, 2200)
      } else {
        toast(data.error || 'Error al enviar', 'error')
      }
    } catch {
      toast('Error de conexión', 'error')
    }
    setLoading(false)
  }

  return (
    <>
      <LrrModal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Deja tu reseña"
        subtitle="Cuéntanos cómo fue tu experiencia con Limpieza RR"
        icon={<Star size={18} />}
        maxWidth="440px"
      >
        {sent ? (
          <div className={styles.sentState} style={{ padding: '24px 8px' }}>
            <div style={{ color: 'var(--color-success)', marginBottom: '10px', display: 'inline-flex' }}>
              <CheckCircle2 size={42} />
            </div>
            <h4>¡Muchas gracias!</h4>
            <p>Tu reseña ha sido enviada y la compartiremos con otros clientes.</p>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} style={{ gap: '14px' }}>
            <div className={styles.starRow} style={{ justifyContent: 'center' }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setEstrellas(s)}
                  aria-label={`${s} estrella${s > 1 ? 's' : ''}`}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
                >
                  <Star
                    size={28}
                    fill={s <= estrellas ? 'var(--color-amber)' : 'transparent'}
                    color={s <= estrellas ? 'var(--color-amber)' : 'var(--border-strong)'}
                  />
                </button>
              ))}
              <span className={`${styles.starCount} tabular-nums`}>{estrellas}/5</span>
            </div>

            <div>
              <LrrTextArea
                placeholder="Ej: Excelentes productos, llegaron rápido y la calidad es increíble..."
                value={comentario}
                onChange={setComentario}
                rows={4}
                required
                maxLength={500}
              />
              <span className={styles.charCount} style={{ display: 'block', textAlign: 'right', marginTop: '4px' }}>
                {comentario.length}/500
              </span>
            </div>

            <LrrTextInput
              type="tel"
              placeholder="Tu teléfono (opcional, para verificar la compra)"
              value={telefono}
              onChange={setTelefono}
              maxLength={15}
            />

            <LrrButton
              type="submit"
              fullWidth
              loading={loading}
              disabled={!comentario.trim()}
              leftIcon={<Send size={16} />}
            >
              Publicar reseña
            </LrrButton>
          </form>
        )}
      </LrrModal>

      <button
        type="button"
        className={styles.fab}
        onClick={() => setOpen(!open)}
        aria-label="Dejar una reseña"
        id="review-fab"
        title="Dejar una reseña"
      >
        <MessageSquarePlus size={18} />
        <span className={styles.fabLabel}>Reseña</span>
      </button>
    </>
  )
}
