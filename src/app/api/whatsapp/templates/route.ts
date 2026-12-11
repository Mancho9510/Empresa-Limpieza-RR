import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { DEFAULT_WHATSAPP_TEMPLATES } from '@/lib/whatsapp/templates'
import { isTableMissingError } from '@/lib/whatsapp/service'

const CreateTemplateSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(80)
    .transform((s) =>
      s
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-_]/g, '_')
    ),
  name: z.string().min(1, 'Nombre requerido').max(140),
  event_key: z.string().min(1).max(80),
  target_type: z.enum(['client', 'group']),
  target_group_slug: z.string().max(80).optional().default(''),
  body: z.string().min(1, 'Contenido requerido').max(4000),
  auto_send: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
})

const UpdateTemplateSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(140).optional(),
  event_key: z.string().min(1).max(80).optional(),
  target_type: z.enum(['client', 'group']).optional(),
  target_group_slug: z.string().max(80).optional(),
  body: z.string().min(1).max(4000).optional(),
  auto_send: z.boolean().optional(),
  active: z.boolean().optional(),
})

/**
 * GET /api/whatsapp/templates
 */
export async function GET() {
  try {
    await requireAdmin()
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_templates')
      .select('*')
      .order('id', { ascending: true })

    if (error) {
      if (isTableMissingError(error)) {
        return Response.json({
          ok: true,
          data: DEFAULT_WHATSAPP_TEMPLATES,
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
 * POST /api/whatsapp/templates
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = CreateTemplateSchema.safeParse(body)
    if (!parsed.success) {
      return Response.json(
        { ok: false, error: 'Datos de plantilla inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_templates')
      .insert({
        ...parsed.data,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      if ((error as { code?: string }).code === '23505') {
        return Response.json(
          { ok: false, error: `Ya existe una plantilla con slug ${parsed.data.slug}` },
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
 * PATCH /api/whatsapp/templates
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = UpdateTemplateSchema.safeParse(body)
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'Datos inválidos' }, { status: 400 })
    }

    const { id, ...fields } = parsed.data
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('whatsapp_templates')
      .update({ ...fields, updated_at: new Date().toISOString() })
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
 * DELETE /api/whatsapp/templates?id=123
 */
export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin()
    const id = Number(request.nextUrl.searchParams.get('id'))
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: 'ID inválido' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.from('whatsapp_templates').delete().eq('id', id)
    if (error) throw error

    return Response.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
