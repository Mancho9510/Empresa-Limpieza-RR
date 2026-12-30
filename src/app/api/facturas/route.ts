import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { NextRequest } from 'next/server'

const BUCKET = 'facturas'
const MAX_PDF_BYTES = 10 * 1024 * 1024
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 días

export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const body = await request.formData()
    const file = body.get('file') as Blob | null
    const pedidoIdRaw = String(body.get('pedidoId') || '').trim()

    if (!file || !pedidoIdRaw) {
      return Response.json({ ok: false, error: 'Faltan datos' }, { status: 400 })
    }

    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(pedidoIdRaw)) {
      return Response.json({ ok: false, error: 'ID de pedido inválido' }, { status: 400 })
    }

    if (file.size > MAX_PDF_BYTES) {
      return Response.json(
        { ok: false, error: 'El PDF de factura no puede superar 10 MB' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Asegurar bucket privado (no exponer PII públicamente)
    try {
      const { error: createErr } = await supabase.storage.createBucket(BUCKET, { public: false })
      if (createErr) {
        await supabase.storage.updateBucket(BUCKET, { public: false }).catch(() => {})
      }
    } catch {
      // Ignorar si no hay permisos para alterar configuración de bucket existente
    }

    const filename = `LRR_${pedidoIdRaw}_${Date.now()}.pdf`
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(filename, file, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (error) throw error

    const { data: signedData, error: signedError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(data.path, SIGNED_URL_TTL_SECONDS)

    if (signedError || !signedData?.signedUrl) {
      throw signedError || new Error('No se pudo generar URL firmada')
    }

    return Response.json({
      ok: true,
      path: data.path,
      url: signedData.signedUrl,
      expiresIn: SIGNED_URL_TTL_SECONDS,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error del servidor'
    const status = message === 'No autorizado' ? 401 : 500
    console.error('Error guardando factura:', err)
    return Response.json({ ok: false, error: message }, { status })
  }
}
