import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin, requireSuperAdmin, validateAdminSession } from '@/lib/auth/session'
import {
  ProductoSchema,
  ProductoUpdateSchema,
  ActualizarStockSchema,
  ActualizarPrecioSchema,
  ActualizarCostoSchema,
} from '@/lib/validators/schemas'
import { redis } from '@/lib/redis'

const BUCKET = 'productos'

export const PUBLIC_PRODUCT_COLUMNS =
  'id, nombre, tamano, precio, categoria, destacado, emoji, descripcion, imagen, imagen2, imagen3, stock, created_at, updated_at'

const CACHE_KEY_PUBLIC = 'catalogo_productos_public'
const CACHE_KEY_ADMIN = 'catalogo_productos_admin'

/**
 * Invalida la caché de productos en Redis.
 */
async function invalidarCache() {
  if (redis) {
    await Promise.all([
      redis.del(CACHE_KEY_PUBLIC),
      redis.del(CACHE_KEY_ADMIN),
      redis.del('catalogo_productos'),
    ]).catch(() => {})
  }
}

/**
 * GET /api/productos
 * Público: devuelve catálogo sin columna `costo`.
 * Admin autenticado: devuelve catálogo completo incluyendo `costo`.
 */
export async function GET() {
  try {
    const session = await validateAdminSession()
    const isAdmin = Boolean(session && ['admin', 'superadmin'].includes(session.role))
    const cacheKey = isAdmin ? CACHE_KEY_ADMIN : CACHE_KEY_PUBLIC

    if (redis) {
      const cached = await redis.get(cacheKey).catch(() => null)
      if (cached) {
        const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached
        return Response.json({ ok: true, data: parsed, cached: true })
      }
    }

    const supabase = createAdminClient()
    const columns = isAdmin ? '*' : PUBLIC_PRODUCT_COLUMNS

    const { data, error } = await supabase
      .from('productos')
      .select(columns)
      .order('categoria', { ascending: true })
      .order('nombre', { ascending: true })

    if (error) throw error

    if (redis && data) {
      await redis.set(cacheKey, JSON.stringify(data), { ex: 300 }).catch(() => {})
    }

    return Response.json({ ok: true, data: data || [] })
  } catch (err) {
    console.error('Error fetching productos:', err)
    return Response.json(
      { ok: false, error: 'Error al obtener productos' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/productos
 * - accion: "crear" | "actualizar_stock" | "actualizar_precio" | "actualizar_costo" | "eliminar" | "editar"
 * - "actualizar_precio", "actualizar_costo" y "eliminar" requieren superadmin
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const accion = body.accion || 'crear'
    const supabase = createAdminClient()

    if (accion === 'actualizar_precio' || accion === 'actualizar_costo' || accion === 'eliminar') {
      await requireSuperAdmin()
    } else {
      await requireAdmin()
    }

    let resultData = null

    switch (accion) {
      case 'crear': {
        const parsed = ProductoSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: 'Datos inválidos', details: parsed.error.flatten() },
            { status: 400 }
          )
        }
        const { data, error } = await supabase
          .from('productos')
          .insert(parsed.data)
          .select()
          .single()
        if (error) throw error
        resultData = data
        break
      }

      case 'editar': {
        const { id, ...rawFields } = body
        delete rawFields.accion
        if (!id) {
          return Response.json({ ok: false, error: 'ID requerido' }, { status: 400 })
        }

        const parsed = ProductoUpdateSchema.safeParse(rawFields)
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: 'Datos de actualización inválidos', details: parsed.error.flatten() },
            { status: 400 }
          )
        }

        if (parsed.data.precio !== undefined || parsed.data.costo !== undefined) {
          await requireSuperAdmin()
        }

        const { data, error } = await supabase
          .from('productos')
          .update(parsed.data)
          .eq('id', id)
          .select()
          .single()
        if (error) throw error
        resultData = data
        break
      }

      case 'eliminar': {
        const { id } = body
        if (!id) return Response.json({ ok: false, error: 'ID requerido' }, { status: 400 })
        const { error } = await supabase.from('productos').delete().eq('id', id)
        if (error) throw error
        break
      }

      case 'actualizar_stock': {
        const parsed = ActualizarStockSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json({ ok: false, error: 'Datos de stock inválidos' }, { status: 400 })
        }
        const qty = parsed.data.qty || 1
        let error = null

        if (parsed.data.operacion === 'restar') {
          const res = await supabase.rpc('decrement_stock', { product_id: parsed.data.id, qty })
          error = res.error
        } else if (parsed.data.operacion === 'sumar') {
          const res = await supabase.rpc('increment_stock', { product_id: parsed.data.id, qty })
          error = res.error
        } else {
          const res = await supabase
            .from('productos')
            .update({ stock: parsed.data.stock })
            .eq('id', parsed.data.id)
          error = res.error
        }
        if (error) throw error
        break
      }

      case 'actualizar_precio': {
        const parsed = ActualizarPrecioSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: 'Datos de precio inválidos', details: parsed.error.flatten() },
            { status: 400 }
          )
        }
        const { error } = await supabase
          .from('productos')
          .update({ precio: parsed.data.precio })
          .eq('id', parsed.data.id)
        if (error) throw error
        break
      }

      case 'actualizar_costo': {
        const parsed = ActualizarCostoSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: 'Datos de costo inválidos', details: parsed.error.flatten() },
            { status: 400 }
          )
        }
        const { error } = await supabase
          .from('productos')
          .update({ costo: parsed.data.costo })
          .eq('id', parsed.data.id)
        if (error) throw error
        break
      }

      default:
        return Response.json({ ok: false, error: 'Acción no válida' }, { status: 400 })
    }

    await invalidarCache()
    return Response.json({ ok: true, ...(resultData ? { data: resultData } : {}) })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    return Response.json({ ok: false, error: message }, { status })
  }
}

/**
 * PUT /api/productos — Upload de imagen a Supabase Storage
 */
export async function PUT(request: NextRequest) {
  try {
    await requireAdmin()
    const supabase = createAdminClient()

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const slot = (formData.get('slot') as string) || '1'

    if (!file) {
      return Response.json({ ok: false, error: 'No se recibió ningún archivo' }, { status: 400 })
    }

    if (!file.type.startsWith('image/')) {
      return Response.json({ ok: false, error: 'El archivo debe ser una imagen' }, { status: 400 })
    }

    if (file.size > 5 * 1024 * 1024) {
      return Response.json({ ok: false, error: 'La imagen no puede superar 5 MB' }, { status: 400 })
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const fileName = `producto_${Date.now()}_${slot}.${ext}`
    const arrayBuffer = await file.arrayBuffer()
    const buffer = new Uint8Array(arrayBuffer)

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) throw uploadError

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(fileName)

    return Response.json({ ok: true, url: urlData.publicUrl, fileName })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    console.error('Error upload imagen:', err)
    return Response.json({ ok: false, error: message }, { status })
  }
}
