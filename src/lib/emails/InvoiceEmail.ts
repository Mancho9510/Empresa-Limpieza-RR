import {
  ADMIN_EMAIL,
  BRAND_NAME,
  PAYMENT_ACCOUNT,
  PUBLIC_SUPPORT_EMAIL,
  SITE_URL,
  WA_ENABLED,
  WA_NUMBER,
  buildWhatsAppUrl,
  formatWhatsAppDisplay,
} from '@/lib/config/brand'
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/orders'
import { escapeHtml, fmtCOP } from '@/lib/utils/format'

interface EmailOrderItem {
  nombre?: string
  tamano?: string
  qty?: number
  precio?: number
}

interface EmailOrderPayload {
  id?: number | string
  nombre?: string
  telefono?: string
  correo?: string
  direccion?: string
  casa?: string
  barrio?: string
  ciudad?: string
  zona_envio?: string
  pago?: string
  nota?: string
  subtotal?: number
  descuento?: number
  cupon?: string
  costo_envio?: number
  total?: number
  productos_json?: EmailOrderItem[]
}

function buildProductRows(pedido: EmailOrderPayload): string {
  const items = Array.isArray(pedido.productos_json) ? pedido.productos_json : []
  return items
    .map((item) => {
      const qty = Number(item.qty) || 1
      const precio = Number(item.precio) || 0
      const nombre = escapeHtml(item.nombre || 'Producto')
      const tamano = item.tamano ? ` <small style="color:#64748b;">(${escapeHtml(item.tamano)})</small>` : ''
      return `
      <tr>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;color:#1e293b;">
          <strong>${nombre}${tamano}</strong>
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#475569;">${qty}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;text-align:right;color:#1e293b;">${fmtCOP(precio)}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#0F766E;">${fmtCOP(precio * qty)}</td>
      </tr>`
    })
    .join('')
}

/**
 * Email para el CLIENTE — versión amigable y con valores escapados.
 */
export function generateClientEmailHtml(pedido: EmailOrderPayload): string {
  const orderDate = new Date().toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const orderId = `LRR-${String(pedido.id || '?').padStart(5, '0')}`
  const pagoLabel = escapeHtml(PAYMENT_METHOD_LABELS[pedido.pago || ''] || pedido.pago || '')
  const waDisplay = WA_ENABLED ? escapeHtml(formatWhatsAppDisplay(WA_NUMBER)) : ''
  const waConfirmUrl = WA_ENABLED
    ? buildWhatsAppUrl(
        WA_NUMBER,
        `Hola, mi pedido es ${orderId}, aquí está mi comprobante de pago`
      )
    : ''
  const waHomeUrl = WA_ENABLED ? buildWhatsAppUrl(WA_NUMBER) : ''
  const supportEmail = escapeHtml(PUBLIC_SUPPORT_EMAIL)

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Confirmación de Pedido — ${escapeHtml(BRAND_NAME)}</title></head>
<body style="font-family:'Segoe UI',Tahoma,sans-serif;background:#f1f5f9;margin:0;padding:40px 20px;">
  <div style="max-width:580px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
    <div style="background:linear-gradient(135deg,#0D9488,#0F766E);padding:32px 24px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:26px;font-weight:800;">${escapeHtml(BRAND_NAME)}</h1>
      <p style="color:rgba(255,255,255,0.88);margin:8px 0 0;font-size:15px;">¡Tu pedido ha sido confirmado!</p>
    </div>

    <div style="padding:28px 28px 0;">
      <p style="font-size:17px;color:#0f172a;margin:0 0 6px;">Hola <strong>${escapeHtml(pedido.nombre)}</strong>,</p>
      <p style="color:#475569;line-height:1.6;margin:0 0 20px;">Hemos recibido tu pedido exitosamente. ${WA_ENABLED ? 'Te contactaremos pronto por WhatsApp para coordinar la entrega.' : 'Te contactaremos pronto por correo para coordinar la entrega.'}</p>

      <div style="background:#f8fafc;border-radius:10px;padding:16px;margin-bottom:24px;border-left:4px solid #0D9488;">
        <p style="margin:4px 0;color:#475569;font-size:14px;"><strong style="color:#0f172a;">N° Orden:</strong> ${escapeHtml(orderId)}</p>
        <p style="margin:4px 0;color:#475569;font-size:14px;"><strong style="color:#0f172a;">Fecha:</strong> ${escapeHtml(orderDate)}</p>
        <p style="margin:4px 0;color:#475569;font-size:14px;"><strong style="color:#0f172a;">Dirección:</strong> ${escapeHtml(pedido.direccion)}${pedido.casa ? `, ${escapeHtml(pedido.casa)}` : ''}, ${escapeHtml(pedido.barrio)} — ${escapeHtml(pedido.ciudad)}</p>
        ${pedido.zona_envio ? `<p style="margin:4px 0;color:#475569;font-size:14px;"><strong style="color:#0f172a;">Zona:</strong> ${escapeHtml(pedido.zona_envio)}</p>` : ''}
        <p style="margin:4px 0;color:#475569;font-size:14px;"><strong style="color:#0f172a;">Pago:</strong> ${pagoLabel}</p>
      </div>

      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:20px;">
        <thead>
          <tr style="background:#0D9488;">
            <th style="padding:10px 8px;color:#fff;text-align:left;font-size:13px;border-radius:6px 0 0 0;">Producto</th>
            <th style="padding:10px 8px;color:#fff;text-align:center;font-size:13px;">Cant.</th>
            <th style="padding:10px 8px;color:#fff;text-align:right;font-size:13px;">Precio</th>
            <th style="padding:10px 8px;color:#fff;text-align:right;font-size:13px;border-radius:0 6px 0 0;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${buildProductRows(pedido)}</tbody>
      </table>

      <div style="text-align:right;border-top:2px solid #e2e8f0;padding-top:14px;margin-bottom:24px;">
        <p style="margin:4px 0;color:#475569;font-size:14px;">Subtotal: <strong>${fmtCOP(pedido.subtotal)}</strong></p>
        ${(pedido.descuento || 0) > 0 ? `<p style="margin:4px 0;color:#16a34a;font-size:14px;">Descuento (${escapeHtml(pedido.cupon || '')}): <strong>-${fmtCOP(pedido.descuento)}</strong></p>` : ''}
        <p style="margin:4px 0;color:#475569;font-size:14px;">Envío: <strong>${(pedido.costo_envio || 0) > 0 ? fmtCOP(pedido.costo_envio) : 'A convenir'}</strong></p>
        <div style="font-size:20px;font-weight:800;color:#0F766E;margin-top:8px;">TOTAL: ${fmtCOP(pedido.total)}</div>
      </div>

      ${pedido.pago !== 'CONTRA_ENTREGA' ? `
      <div style="background:#fef9e7;border:1px dashed #f59e0b;border-radius:10px;padding:16px;margin-bottom:24px;">
        <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#92400e;">Recuerda realizar tu pago</p>
        <p style="margin:0;font-size:14px;color:#b45309;">Nequi / Daviplata / Bre-B: <strong>${escapeHtml(PAYMENT_ACCOUNT)}</strong></p>
        <p style="margin:6px 0 0;font-size:12px;color:#b45309;">${WA_ENABLED ? `Envía el comprobante por WhatsApp al: <strong>${waDisplay}</strong>` : `Envía el comprobante al correo: <strong>${supportEmail}</strong>`}</p>
      </div>` : ''}

      <div style="text-align:center;margin-bottom:28px;">
        <a href="${escapeHtml(WA_ENABLED ? waConfirmUrl : `${SITE_URL}/pedidos`)}"
           style="background:#0D9488;color:#fff;text-decoration:none;padding:14px 28px;border-radius:50px;font-weight:700;font-size:15px;display:inline-block;">
          ${WA_ENABLED ? 'Confirmar por WhatsApp' : 'Rastrear mi pedido'}
        </a>
      </div>
    </div>

    <div style="background:#f8fafc;padding:20px;text-align:center;border-top:1px solid #e2e8f0;">
      <p style="margin:0;color:#64748b;font-size:13px;line-height:1.6;">
        <strong>${escapeHtml(BRAND_NAME)}</strong> — Productos de Aseo Premium<br>
        ${WA_ENABLED ? `WhatsApp: <a href="${escapeHtml(waHomeUrl)}" style="color:#0F766E;">${waDisplay}</a> | ` : ''}<a href="mailto:${escapeHtml(ADMIN_EMAIL)}" style="color:#0F766E;">${escapeHtml(ADMIN_EMAIL)}</a>
      </p>
    </div>
  </div>
</body>
</html>`
}

/**
 * Email para el ADMINISTRADOR — versión completa con todos los datos escapados.
 */
export function generateAdminEmailHtml(pedido: EmailOrderPayload): string {
  const orderDate = new Date().toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const orderId = `LRR-${String(pedido.id || '?').padStart(5, '0')}`
  const clientWaHref = buildWhatsAppUrl(
    pedido.telefono || '',
    `Hola ${pedido.nombre || ''}, soy de ${BRAND_NAME}. Tu pedido ${orderId} fue recibido y está siendo procesado.`
  )

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Nuevo Pedido Admin — ${escapeHtml(orderId)}</title></head>
<body style="font-family:'Segoe UI',Tahoma,sans-serif;background:#080D0C;margin:0;padding:30px 20px;">
  <div style="max-width:620px;margin:0 auto;background:#121F1C;border-radius:16px;overflow:hidden;border:1px solid rgba(45,212,191,0.2);">
    <div style="background:#0D9488;padding:20px 24px;display:flex;align-items:center;justify-content:space-between;">
      <div>
        <h2 style="color:#fff;margin:0;font-size:20px;">Nuevo Pedido Recibido</h2>
        <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:13px;">${escapeHtml(orderDate)}</p>
      </div>
      <div style="background:rgba(255,255,255,0.18);padding:8px 16px;border-radius:50px;">
        <span style="color:#fff;font-weight:800;font-size:16px;">${escapeHtml(orderId)}</span>
      </div>
    </div>

    <div style="padding:24px;">
      <div style="background:#080D0C;border-radius:10px;padding:16px;margin-bottom:16px;border:1px solid rgba(45,212,191,0.15);">
        <p style="color:#8A9A94;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 10px;">Datos del Cliente</p>
        <p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Nombre:</strong> ${escapeHtml(pedido.nombre)}</p>
        <p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Teléfono:</strong> <a href="${escapeHtml(buildWhatsAppUrl(pedido.telefono || ''))}" style="color:#2DD4BF;">${escapeHtml(formatWhatsAppDisplay(pedido.telefono || ''))}</a></p>
        ${pedido.correo ? `<p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Correo:</strong> ${escapeHtml(pedido.correo)}</p>` : ''}
        <p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Dirección:</strong> ${escapeHtml(pedido.direccion)}${pedido.casa ? `, ${escapeHtml(pedido.casa)}` : ''}</p>
        <p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Barrio / Ciudad:</strong> ${escapeHtml(pedido.barrio)} — ${escapeHtml(pedido.ciudad)}</p>
        ${pedido.zona_envio ? `<p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Zona:</strong> ${escapeHtml(pedido.zona_envio)}</p>` : ''}
        <p style="margin:5px 0;color:#F1F5F3;font-size:14px;"><strong>Pago:</strong> ${escapeHtml(pedido.pago)}</p>
        ${pedido.nota ? `<p style="margin:5px 0;color:#fbbf24;font-size:14px;"><strong>Nota:</strong> ${escapeHtml(pedido.nota)}</p>` : ''}
      </div>

      <div style="margin-bottom:16px;background:#ffffff;border-radius:10px;overflow:hidden;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          <thead>
            <tr style="background:#0F766E;">
              <th style="padding:8px;color:#fff;text-align:left;font-size:12px;">Producto</th>
              <th style="padding:8px;color:#fff;text-align:center;font-size:12px;">Cant.</th>
              <th style="padding:8px;color:#fff;text-align:right;font-size:12px;">Precio</th>
              <th style="padding:8px;color:#fff;text-align:right;font-size:12px;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${buildProductRows(pedido)}</tbody>
        </table>
      </div>

      <div style="background:#080D0C;border-radius:10px;padding:16px;margin-bottom:16px;border:1px solid rgba(45,212,191,0.15);text-align:right;">
        <p style="margin:4px 0;color:#C8D5D0;font-size:14px;">Subtotal: <strong style="color:#F1F5F3;">${fmtCOP(pedido.subtotal)}</strong></p>
        ${(pedido.descuento || 0) > 0 ? `<p style="margin:4px 0;color:#34D399;font-size:14px;">Descuento (${escapeHtml(pedido.cupon || 'General')}): <strong>-${fmtCOP(pedido.descuento)}</strong></p>` : ''}
        <p style="margin:4px 0;color:#C8D5D0;font-size:14px;">Envío: <strong style="color:#F1F5F3;">${(pedido.costo_envio || 0) > 0 ? fmtCOP(pedido.costo_envio) : 'A convenir'}</strong></p>
        <div style="font-size:22px;font-weight:800;color:#2DD4BF;margin-top:8px;">TOTAL: ${fmtCOP(pedido.total)}</div>
      </div>

      <div style="text-align:center;">
        <a href="${escapeHtml(clientWaHref)}"
           style="background:#0D9488;color:#fff;text-decoration:none;padding:12px 24px;border-radius:50px;font-weight:700;font-size:14px;display:inline-block;margin-right:10px;">
          Contactar Cliente
        </a>
        <a href="${escapeHtml(`${SITE_URL}/admin/pedidos`)}"
           style="background:#172825;color:#fff;text-decoration:none;padding:12px 24px;border-radius:50px;font-weight:700;font-size:14px;display:inline-block;border:1px solid rgba(45,212,191,0.3);">
          Ver en Admin
        </a>
      </div>
    </div>
  </div>
</body>
</html>`
}

export { generateAdminEmailHtml as generateInvoiceEmailHtml }
