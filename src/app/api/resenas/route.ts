import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { CalificacionSchema } from '@/lib/validators/schemas'
import { NextRequest } from 'next/server'
import { redis } from '@/lib/redis'
import {
  getClientIp,
  reportRateLimitFailOpen,
  warnMissingRateLimitConfig,
} from '@/lib/ratelimit'
import { Ratelimit } from '@upstash/ratelimit'
import { z } from 'zod'

const reviewLimit = redis
  ? new Ratelimit({
      redis: redis,
      limiter: Ratelimit.slidingWindow(3, '1 h'),
    })
  : null

const UpdateResenaSchema = z.object({
  id: z.number().int().positive(),
  aprobado: z.boolean(),
})

/**
 * GET /api/resenas
 * Público: últimas reseñas aprobadas.
 * Admin (`?admin=true`): todas las reseñas con stats de moderación.
 */
export async function GET(request: NextRequest) {
  try {
    const isAdminQuery = request.nextUrl.searchParams.get('admin') === 'true'

    if (isAdminQuery) {
      await requireAdmin()
      const supabase = createAdminClient()

      const { data, error } = await supabase
        .from('calificaciones')
        .select('id, telefono, estrellas, comentario, fecha, aprobado')
        .order('fecha', { ascending: false })

      if (error) throw error

      const list = data || []
      const total = list.length
      const aprobadas = list.filter((r) => r.aprobado !== false).length
      const ocultas = total - aprobadas
      const sum = list.reduce((acc, r) => acc + Number(r.estrellas || 0), 0)
      const avg = total > 0 ? parseFloat((sum / total).toFixed(1)) : 0

      return Response.json({
        ok: true,
        data: list,
        stats: { total, aprobadas, ocultas, avg },
      })
    }

    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('calificaciones')
      .select('id, estrellas, comentario, fecha')
      .eq('aprobado', true)
      .order('fecha', { ascending: false })
      .limit(20)

    if (error) throw error

    const total = data?.length || 0
    const sum = data?.reduce((acc, r) => acc + r.estrellas, 0) || 0
    const avg = total > 0 ? (sum / total).toFixed(1) : '0'

    return Response.json({
      ok: true,
      data: (data || []).map((r) => ({ ...r, telefono: '' })),
      stats: {
        total,
        avg: parseFloat(avg),
      },
    })
  } catch (err) {
    console.error('Error resenas:', err)
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * POST /api/resenas
 * Público: enviar una calificación.
 */
export async function POST(request: NextRequest) {
  try {
    if (!reviewLimit) {
      warnMissingRateLimitConfig('resenas')
    } else {
      try {
        const ip = getClientIp(request.headers)
        const { success } = await reviewLimit.limit(`review_${ip}`)
        if (!success) {
          return Response.json(
            { ok: false, error: 'Has enviado demasiadas reseñas. Intenta más tarde.' },
            { status: 429 }
          )
        }
      } catch (rlError) {
        reportRateLimitFailOpen('resenas', rlError)
      }
    }

    const body = await request.json()
    const parsed = CalificacionSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json({ ok: false, error: 'Datos inválidos' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase
      .from('calificaciones')
      .insert({ ...parsed.data, aprobado: true })

    if (error) throw error

    return Response.json({ ok: true })
  } catch (err) {
    console.error('Error posting resena:', err)
    return Response.json({ ok: false, error: 'Error del servidor' }, { status: 500 })
  }
}

/**
 * PATCH /api/resenas
 * Admin: aprobar u ocultar una reseña.
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.json()
    const parsed = UpdateResenaSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json({ ok: false, error: 'Datos inválidos' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('calificaciones')
      .update({ aprobado: parsed.data.aprobado })
      .eq('id', parsed.data.id)
      .select('id, telefono, estrellas, comentario, fecha, aprobado')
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
 * DELETE /api/resenas?id=123
 * Admin: eliminar reseña.
 */
export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin()
    const idParam = request.nextUrl.searchParams.get('id')
    const id = Number(idParam)
    if (!idParam || !Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: 'ID inválido' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase.from('calificaciones').delete().eq('id', id)
    if (error) throw error

    return Response.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}
