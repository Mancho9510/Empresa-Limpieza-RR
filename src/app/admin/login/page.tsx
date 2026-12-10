'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Lock, ArrowLeft, AlertCircle } from 'lucide-react'
import { postLogin } from '@/lib/store/api-client'
import { LrrButton, LrrTextInput } from '@/components/ui'
import { BRAND_NAME } from '@/lib/config/brand'
import styles from './login.module.css'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) return

    setLoading(true)
    setError('')

    try {
      const res = await postLogin(email.trim(), password)
      if (res.ok) {
        router.push('/admin/dashboard')
      } else {
        setError('Correo o contraseña incorrectos')
      }
    } catch {
      setError('Error al conectar con el servidor')
    }

    setLoading(false)
  }

  return (
    <div className={styles.page}>
      <div className={`lrr-card ${styles.card}`}>
        <div className={styles.logo}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'var(--brand-gradient-subtle)',
              border: '1px solid var(--border-active)',
              color: 'var(--color-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px',
            }}
          >
            <Lock size={26} />
          </div>
          <h1 className={styles.title}>Panel Admin</h1>
          <p className={styles.subtitle}>{BRAND_NAME}</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <LrrTextInput
            id="admin-email"
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="admin@limpiezarr.com"
            autoComplete="email"
            autoFocus
            required
          />

          <LrrTextInput
            id="admin-password"
            label="Contraseña"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="••••••••••••"
            autoComplete="current-password"
            required
          />

          {error && (
            <div className={styles.error} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <AlertCircle size={15} /> {error}
            </div>
          )}

          <LrrButton
            type="submit"
            size="lg"
            fullWidth
            loading={loading}
            style={{ marginTop: '6px' }}
          >
            Acceder al panel
          </LrrButton>
        </form>

        <p className={styles.back}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <ArrowLeft size={14} /> Volver a la tienda
          </Link>
        </p>
      </div>
    </div>
  )
}
