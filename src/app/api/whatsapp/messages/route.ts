import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth/session'
import { sanitizePostgrestSearch } from '@/lib/utils/format'
import { isTableMissingError } from '@/lib/whatsapp/service'

/**
 * GET /api/whatsapp/messages?type=client|group&q=...
 * Admin: historial de mensajes enviados y recibidos.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    const { searchParams } = request.nextUrl
    const type = searchParams.get('type')
    const rawSearch = searchParams.get('q')

    const supabase = createAdminClient()
    let query = supabase
      .from('whatsapp_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80)

    if (type === 'client' || type === 'group') {
      query = query.eq('target_type', type)
    }

    if (rawSearch) {
      const search = sanitizePostgrestSearch(rawSearch)
      if (search) {
        query = query.or(
          `recipient_name.ilike.%${search}%,recipient_jid.ilike.%${search}%,message_text.ilike.%${search}%`
        )
      }
    }

    const { data, error } = await query
    if (error) {
      if (isTableMissingError(error)) {
        return Response.json({ ok: true, data: [], tableMissing: true })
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
