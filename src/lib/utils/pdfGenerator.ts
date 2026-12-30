import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  ADMIN_EMAIL,
  BRAND_NAME,
  WA_ENABLED,
  WA_NUMBER,
  formatWhatsAppDisplay,
} from '@/lib/config/brand'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'

interface PdfOrderItem {
  nombre: string
  tamano?: string
  qty?: number
  precio?: number
}

interface PdfOrder {
  id: number | string
  fecha: string
  estado_pago: string
  nombre: string
  telefono: string
  direccion?: string
  barrio?: string
  ciudad?: string
  subtotal?: number
  total: number
  descuento?: number
  cupon?: string
  costo_envio?: number
  productos_json?: PdfOrderItem[]
}

type JsPdfWithTable = jsPDF & { lastAutoTable?: { finalY?: number } }

export async function generarFacturaPDF(pedido: PdfOrder) {
  const doc = new jsPDF() as JsPdfWithTable

  const primaryColor: [number, number, number] = [13, 148, 136]
  const textColor: [number, number, number] = [51, 51, 51]

  try {
    const resLogo = await fetch('/icons/icon-512.png')
    if (resLogo.ok) {
      const blob = await resLogo.blob()
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result as string)
        reader.readAsDataURL(blob)
      })
      doc.addImage(base64, 'PNG', 14, 10, 30, 30)
    }
  } catch (err) {
    console.warn('No se pudo cargar el logo de la factura', err)
  }

  doc.setFontSize(22)
  doc.setTextColor(...primaryColor)
  doc.text(BRAND_NAME, 140, 25, { align: 'center' })

  doc.setFontSize(10)
  doc.setTextColor(...textColor)
  doc.text('Productos de Limpieza Premium', 140, 32, { align: 'center' })
  doc.text(
    WA_ENABLED && WA_NUMBER
      ? `WhatsApp: ${formatWhatsAppDisplay(WA_NUMBER)}`
      : `Contacto: ${ADMIN_EMAIL}`,
    140,
    40,
    { align: 'center' }
  )

  doc.setDrawColor(200, 200, 200)
  doc.line(14, 75, 196, 75)

  doc.setFontSize(14)
  doc.setTextColor(...primaryColor)
  doc.text('RECIBO DE VENTA', 14, 85)

  doc.setFontSize(10)
  doc.setTextColor(...textColor)
  doc.text(`N° Orden: LRR-${String(pedido.id).padStart(5, '0')}`, 14, 95)
  doc.text(`Fecha: ${fmtDateCO(pedido.fecha)}`, 14, 101)
  doc.text(`Estado Pago: ${pedido.estado_pago}`, 14, 107)

  doc.setFontSize(12)
  doc.text('Facturado a:', 120, 85)
  doc.setFontSize(10)
  doc.text(`Nombre: ${pedido.nombre}`, 120, 95)
  doc.text(`Teléfono: ${pedido.telefono}`, 120, 101)
  doc.text(`Dirección: ${pedido.direccion || 'N/A'}, ${pedido.barrio || ''}`, 120, 107)
  if (pedido.ciudad) doc.text(`Ciudad: ${pedido.ciudad}`, 120, 113)

  const items = Array.isArray(pedido.productos_json) ? pedido.productos_json : []
  const tableBody = items.map((item) => {
    const qty = Number(item.qty) || 1
    const p = Number(item.precio) || 0
    return [
      item.nombre + (item.tamano ? ` (${item.tamano})` : ''),
      qty,
      fmtCOP(p),
      fmtCOP(p * qty),
    ]
  })

  autoTable(doc, {
    startY: 125,
    head: [['Descripción', 'Cantidad', 'V. Unitario', 'Subtotal']],
    body: tableBody,
    theme: 'striped',
    headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    margin: { top: 10 },
  })

  const finalY = doc.lastAutoTable?.finalY || 150

  doc.setFontSize(11)
  doc.text('Subtotal:', 140, finalY + 15)
  doc.text(fmtCOP(pedido.subtotal || pedido.total), 180, finalY + 15, { align: 'right' })

  if ((pedido.descuento || 0) > 0 || pedido.cupon) {
    doc.setTextColor(239, 68, 68)
    doc.text(`Descuento (${pedido.cupon || 'General'}):`, 140, finalY + 22)
    doc.text(`-${fmtCOP(pedido.descuento)}`, 180, finalY + 22, { align: 'right' })
    doc.setTextColor(...textColor)
  }

  if ((pedido.costo_envio || 0) > 0) {
    doc.text('Envío:', 140, finalY + 29)
    doc.text(fmtCOP(pedido.costo_envio), 180, finalY + 29, { align: 'right' })
  }

  doc.setFontSize(14)
  doc.setFont('', 'bold')
  const totalOffset = (pedido.costo_envio || 0) > 0 ? 38 : (pedido.descuento || 0) > 0 ? 31 : 24
  doc.text('TOTAL:', 140, finalY + totalOffset)
  doc.setTextColor(...primaryColor)
  doc.text(fmtCOP(pedido.total), 180, finalY + totalOffset, { align: 'right' })

  doc.setFont('', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(150, 150, 150)
  doc.text(`¡Gracias por confiar en ${BRAND_NAME}!`, 105, 280, { align: 'center' })
  doc.text('Este documento sirve como soporte de su compra.', 105, 285, { align: 'center' })

  return doc.output('blob')
}
