import { NextRequest } from 'next/server'
import { hash } from 'bcryptjs'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireSuperAdmin } from '@/lib/auth/session'

const CreateUserSchema = z.object({
  email: z.string().email('Correo inválido'),
  password: z.string().min(10, 'Mínimo 10 caracteres'),
  role: z.enum(['admin', 'superadmin']).default('admin'),
})

const UpdateUserSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String).refine((s) => s.length > 0),
  role: z.enum(['admin', 'superadmin']).optional(),
  password: z.string().min(10, 'Mínimo 10 caracteres').optional().or(z.literal('')),
})

/**
 * GET /api/admin/usuarios
 * SuperAdmin: lista administradores sin exponer password_hash.
 */
export async function GET() {
  try {
    await requireSuperAdmin()
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('admin_users')
      .select('id, email, role')
      .order('email', { ascending: true })

    if (error) throw error
    return Response.json({ ok: true, data: data || [] })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * POST /api/admin/usuarios
 * SuperAdmin: crear nuevo usuario administrador.
 */
export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await request.json()
    const parsed = CreateUserSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const email = parsed.data.email.toLowerCase().trim()
    const passwordHash = await hash(parsed.data.password, 10)
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('admin_users')
      .insert({
        email,
        password_hash: passwordHash,
        role: parsed.data.role,
      })
      .select('id, email, role')
      .single()

    if (error) {
      if ((error as { code?: string }).code === '23505') {
        return Response.json(
          { ok: false, error: 'Ya existe un usuario con ese correo' },
          { status: 409 }
        )
      }
      throw error
    }

    return Response.json({ ok: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * PATCH /api/admin/usuarios
 * SuperAdmin: actualizar rol o contraseña de un usuario.
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSuperAdmin()
    const body = await request.json()
    const parsed = UpdateUserSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { id, role, password } = parsed.data

    if (String(id) === String(session.userId) && role && role !== 'superadmin') {
      return Response.json(
        { ok: false, error: 'No puedes cambiar tu propio rol de superadmin' },
        { status: 400 }
      )
    }

    const updateFields: Record<string, unknown> = {}
    if (role) updateFields.role = role
    if (password && password.length >= 10) {
      updateFields.password_hash = await hash(password, 10)
    }

    if (Object.keys(updateFields).length === 0) {
      return Response.json({ ok: false, error: 'No hay cambios para aplicar' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('admin_users')
      .update(updateFields)
      .eq('id', id)
      .select('id, email, role')
      .single()

    if (error) throw error
    return Response.json({ ok: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * DELETE /api/admin/usuarios?id=...
 * SuperAdmin: eliminar administrador (protegiendo usuario actual).
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await requireSuperAdmin()
    const id = request.nextUrl.searchParams.get('id')?.trim()
    if (!id) {
      return Response.json({ ok: false, error: 'ID requerido' }, { status: 400 })
    }

    if (String(id) === String(session.userId)) {
      return Response.json(
        { ok: false, error: 'No puedes eliminar tu propio usuario' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { error } = await supabase.from('admin_users').delete().eq('id', id)
    if (error) throw error

    return Response.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
