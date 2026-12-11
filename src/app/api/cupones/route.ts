import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin, requireSuperAdmin } from '@/lib/auth/session'
import { ValidarCuponSchema } from '@/lib/validators/schemas'
import { NextRequest } from 'next/server'
import { z } from 'zod'

const CreateCuponSchema = z.object({
  codigo: z
    .string()
    .min(1, 'El código es requerido')
    .max(50)
    .transform((v) => v.toUpperCase().trim()),
  descripcion: z.string().max(500).optional().default(''),
  tipo: z.enum(['PORCENTAJE', 'VALOR_FIJO']),
  valor: z.number().positive('El valor debe ser positivo'),
  usos_maximos: z.number().int().positive().nullable().optional(),
  vencimiento: z.string().nullable().optional(),
  activo: z.boolean().optional().default(true),
})

const UpdateCuponSchema = z.object({
  id: z.number().int().positive(),
  codigo: z
    .string()
    .min(1)
    .max(50)
    .transform((v) => v.toUpperCase().trim())
    .optional(),
  descripcion: z.string().max(500).optional(),
  tipo: z.enum(['PORCENTAJE', 'VALOR_FIJO']).optional(),
  valor: z.number().positive().optional(),
  usos_maximos: z.number().int().positive().nullable().optional(),
  vencimiento: z.string().nullable().optional(),
  activo: z.boolean().optional(),
})

function normalizeVencimiento(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null
  const val = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    return `${val}T23:59:59-05:00`
  }
  const parsed = new Date(val)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

/**
 * GET /api/cupones?code=XXX
 * Público: validar un cupón por código.
 * Admin (sin code): listar todos los cupones.
 */
export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get('code')

    // ─── Público: validar cupón ─────────────────────────────
    if (code) {
      const parsed = ValidarCuponSchema.safeParse({ code })
      if (!parsed.success) {
        return Response.json({ ok: false, error: 'Código inválido' }, { status: 400 })
      }

      const supabase = await createServerSupabaseClient()

      const { data, error } = await supabase
        .from('cupones')
        .select('codigo, tipo, valor, usos_maximos, usos_actuales, vencimiento')
        .eq('codigo', parsed.data.code.toUpperCase())
        .eq('activo', true)
        .single()

      if (error || !data) {
        return Response.json({ ok: false, error: 'Cupón no encontrado o inactivo' })
      }

      if (data.usos_maximos && data.usos_actuales >= data.usos_maximos) {
        return Response.json({ ok: false, error: 'Cupón agotado' })
      }

      if (data.vencimiento && new Date(data.vencimiento) < new Date()) {
        return Response.json({ ok: false, error: 'Cupón vencido' })
      }

      return Response.json({
        ok: true,
        cupon: {
          code: data.codigo,
          type: data.tipo === 'PORCENTAJE' ? 'pct' : 'fixed',
          value: data.valor,
          label: data.tipo === 'PORCENTAJE' ? `${data.valor}% desc.` : `$${data.valor} desc.`,
        },
      })
    }

    // ─── Admin: listar todos ────────────────────────────────
    await requireAdmin()
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('cupones')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return Response.json({ ok: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * POST /api/cupones
 * Admin: crear un nuevo cupón promocional.
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = CreateCuponSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos de cupón inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    if (parsed.data.tipo === 'PORCENTAJE' && parsed.data.valor > 100) {
      return Response.json(
        { ok: false, error: 'El porcentaje no puede superar 100%' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('cupones')
      .insert({
        codigo: parsed.data.codigo,
        descripcion: parsed.data.descripcion,
        tipo: parsed.data.tipo,
        valor: parsed.data.valor,
        usos_maximos: parsed.data.usos_maximos ?? null,
        vencimiento: normalizeVencimiento(parsed.data.vencimiento),
        activo: parsed.data.activo,
      })
      .select()
      .single()

    if (error) {
      if ((error as { code?: string }).code === '23505') {
        return Response.json(
          { ok: false, error: `Ya existe un cupón con el código ${parsed.data.codigo}` },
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
 * PATCH /api/cupones
 * Admin: actualizar estado o campos de un cupón existente.
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = UpdateCuponSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { id, vencimiento, ...rest } = parsed.data
    const updatePayload: Record<string, unknown> = { ...rest }
    if (vencimiento !== undefined) {
      updatePayload.vencimiento = normalizeVencimiento(vencimiento)
    }

    if (updatePayload.tipo === 'PORCENTAJE' && Number(updatePayload.valor) > 100) {
      return Response.json(
        { ok: false, error: 'El porcentaje no puede superar 100%' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('cupones')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      if ((error as { code?: string }).code === '23505') {
        return Response.json(
          { ok: false, error: 'Ya existe un cupón con ese código' },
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
 * DELETE /api/cupones?id=123
 * SuperAdmin: eliminar cupón.
 */
export async function DELETE(request: NextRequest) {
  try {
    await requireSuperAdmin()
    const idParam = request.nextUrl.searchParams.get('id')
    const id = Number(idParam)
    if (!idParam || !Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: 'ID inválido' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.from('cupones').delete().eq('id', id)
    if (error) throw error

    return Response.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
