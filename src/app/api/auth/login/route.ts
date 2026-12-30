import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createAdminSession } from '@/lib/auth/session'
import { LoginSchema } from '@/lib/validators/schemas'
import {
  getClientIp,
  loginRateLimit,
  reportRateLimitFailOpen,
  warnMissingRateLimitConfig,
} from '@/lib/ratelimit'
import { compare } from 'bcryptjs'

/**
 * POST /api/auth/login
 * Autentica al admin con correo + contraseña y crea sesión JWT.
 * Incluye rate limit dedicado por IP + correo para mitigar fuerza bruta.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = LoginSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos inválidos' },
        { status: 400 }
      )
    }

    const emailNormalized = parsed.data.email.toLowerCase().trim()
    const ip = getClientIp(request.headers)

    if (!loginRateLimit) {
      warnMissingRateLimitConfig('login')
    } else {
      try {
        const { success } = await loginRateLimit.limit(`login_${ip}_${emailNormalized}`)
        if (!success) {
          return Response.json(
            { ok: false, error: 'Demasiados intentos de inicio de sesión. Intenta en 15 minutos.' },
            { status: 429 }
          )
        }
      } catch (rlError) {
        reportRateLimitFailOpen('login', rlError, { ip })
      }
    }

    const { password } = parsed.data
    const supabase = createAdminClient()

    // Buscar admin por correo
    const { data: admin, error } = await supabase
      .from('admin_users')
      .select('id, email, password_hash, role')
      .eq('email', emailNormalized)
      .single()

    if (error || !admin) {
      // Delay para evitar timing attacks (no revelar si el correo existe)
      await new Promise((r) => setTimeout(r, 400))
      return Response.json(
        { ok: false, error: 'Credenciales inválidas' },
        { status: 401 }
      )
    }

    // Verificar contraseña con bcrypt
    const isValid = await compare(password, admin.password_hash)
    if (!isValid) {
      return Response.json(
        { ok: false, error: 'Credenciales inválidas' },
        { status: 401 }
      )
    }

    // Crear sesión JWT
    await createAdminSession(admin.id, admin.role)

    return Response.json({ ok: true })
  } catch (err) {
    console.error('Login error:', err)
    return Response.json(
      { ok: false, error: 'Error del servidor' },
      { status: 500 }
    )
  }
}
