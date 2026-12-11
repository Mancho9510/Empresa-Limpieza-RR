import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { DEFAULT_WHATSAPP_GROUPS } from '@/lib/whatsapp/templates'
import { isTableMissingError } from '@/lib/whatsapp/service'

const CreateGroupSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').max(120),
  slug: z
    .string()
    .min(1)
    .max(60)
    .transform((s) =>
      s
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-_]/g, '_')
    ),
  jid: z.string().max(150).optional().default(''),
  purpose: z.string().max(60).optional().default('operacion'),
  description: z.string().max(400).optional().default(''),
  active: z.boolean().optional().default(true),
})

const UpdateGroupSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(120).optional(),
  jid: z.string().max(150).optional(),
  purpose: z.string().max(60).optional(),
  description: z.string().max(400).optional(),
  active: z.boolean().optional(),
})

/**
 * GET /api/whatsapp/groups
 */
export async function GET() {
  try {
    await requireAdmin()
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_groups')
      .select('*')
      .order('id', { ascending: true })

    if (error) {
      if (isTableMissingError(error)) {
        return Response.json({
          ok: true,
          data: DEFAULT_WHATSAPP_GROUPS,
          tableMissing: true,
        })
      }
      throw error
    }

    return Response.json({ ok: true, data: data || [], tableMissing: false })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * POST /api/whatsapp/groups
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = CreateGroupSchema.safeParse(body)
    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos de grupo inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_groups')
      .insert(parsed.data)
      .select()
      .single()

    if (error) {
      if ((error as { code?: string }).code === '23505') {
        return Response.json(
          { ok: false, error: `Ya existe un grupo con identificador ${parsed.data.slug}` },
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
 * PATCH /api/whatsapp/groups
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = UpdateGroupSchema.safeParse(body)
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'Datos inválidos' }, { status: 400 })
    }

    const { id, ...fields } = parsed.data
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_groups')
      .update(fields)
      .eq('id', id)
      .select()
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
 * DELETE /api/whatsapp/groups?id=123
 */
export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin()
    const id = Number(request.nextUrl.searchParams.get('id'))
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: 'ID inválido' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.from('whatsapp_groups').delete().eq('id', id)
    if (error) throw error

    return Response.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
