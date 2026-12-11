'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Package,
  MapPin,
  CreditCard,
  Landmark,
  Smartphone,
  Zap,
  Banknote,
  CheckCircle2,
  Truck,
} from 'lucide-react'
import { useCart } from '@/lib/store/cart-store'
import {
  LrrButton,
  LrrTextInput,
  LrrTextArea,
  LrrSelect,
  useToast,
} from '@/components/ui'
import {
  DEFAULT_CITY,
  DEFAULT_DEPARTMENT,
  PAYMENT_ACCOUNT,
} from '@/lib/config/brand'
import {
  PAYMENT_METHODS,
  SHIPPING_ZONES_BOGOTA,
} from '@/lib/constants/orders'
import { fmtCOP } from '@/lib/utils/format'
import styles from './Checkout.module.css'

const PAYMENT_ICON = {
  TRANSFERENCIA: Landmark,
  NEQUI: Smartphone,
  BREB: Zap,
  DAVIPLATA: CreditCard,
  CONTRA_ENTREGA: Banknote,
} as const

interface CheckoutFormProps {
  onSuccess?: () => void
  layout?: 'drawer' | 'page'
}

export default function CheckoutForm({ onSuccess, layout = 'drawer' }: CheckoutFormProps) {
  const {
    items,
    total,
    subtotal,
    discount,
    coupon,
    hasFreeShipping,
    freeShippingRemaining,
    freeShippingThreshold,
    clearCart,
  } = useCart()
  const { toast } = useToast()
  const router = useRouter()

  const [formData, setFormData] = useState({
    nombre: '',
    telefono: '',
    correo: '',
    ciudad: DEFAULT_CITY,
    departamento: DEFAULT_DEPARTMENT,
    barrio: '',
    direccion: '',
    casa: '',
    conjunto: '',
    nota: '',
    pago: 'NEQUI',
    zona_envio: '',
  })
  const [loading, setLoading] = useState(false)

  const updateField = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0) {
      toast('Tu carrito está vacío', 'warning')
      return
    }
    if (!formData.zona_envio) {
      toast('Por favor selecciona tu zona de envío', 'warning')
      return
    }

    const cleanPhone = formData.telefono.replace(/\D/g, '')
    if (cleanPhone.length < 7) {
      toast('Ingresa un número de teléfono válido (mínimo 7 dígitos)', 'warning')
      return
    }

    setLoading(true)
    try {
      let notasFinales = formData.nota
      try {
        const utmStr = localStorage.getItem('lrr-utm-tracking')
        if (utmStr) {
          const utm = JSON.parse(utmStr)
          notasFinales += `\n[Tracker: source=${utm.source}, medium=${utm.medium}, campaign=${utm.campaign}]`
        }
      } catch {
        // ignore
      }

      const payload = {
        nombre: formData.nombre.trim(),
        telefono: cleanPhone,
        ciudad: formData.ciudad.trim(),
        departamento: formData.departamento.trim(),
        barrio: formData.barrio.trim(),
        direccion: formData.direccion.trim(),
        casa: formData.casa.trim(),
        conjunto: formData.conjunto.trim(),
        nota: notasFinales.trim(),
        correo: formData.correo.trim(),
        cupon: coupon?.code || '',
        descuento: discount,
        pago: formData.pago,
        zona_envio: formData.zona_envio,
        costo_envio: 0,
        subtotal,
        total,
        productos_json: items.map((item) => ({
          id: String(item.id),
          nombre: item.nombre,
          precio: Number(item.precio),
          qty: Number(item.qty),
          tamano: item.tamano || '',
          emoji: item.emoji || '',
        })),
      }

      const res = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (data.ok) {
        try {
          const savedTotal = data.pedido?.total ?? total
          const savedSubtotal = data.pedido?.subtotal ?? subtotal
          const savedDiscount = data.pedido?.descuento ?? discount
          sessionStorage.setItem(
            'lrr_last_order',
            JSON.stringify({
              id: data.id,
              nombre: formData.nombre,
              telefono: cleanPhone,
              correo: formData.correo,
              ciudad: formData.ciudad,
              barrio: formData.barrio,
              direccion: formData.direccion,
              casa: formData.casa,
              pago: formData.pago,
              zona_envio: formData.zona_envio,
              items,
              subtotal: savedSubtotal,
              discount: savedDiscount,
              total: savedTotal,
              coupon: coupon?.code || null,
            })
          )
        } catch {
          // ignore
        }

        clearCart()
        onSuccess?.()
        router.push('/checkout/success')
      } else {
        toast(data.error || 'Error al procesar el pedido', 'error')
      }
    } catch (err) {
      toast('Error al enviar el pedido', 'error')
      console.error(err)
    }
    setLoading(false)
  }

  const zoneOptions = SHIPPING_ZONES_BOGOTA.map((z) => ({ value: z, label: z }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <form
        onSubmit={handleSubmit}
        id={layout === 'page' ? 'checkout-page-form' : 'checkout-form'}
        style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
      >
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Package size={15} /> Datos de entrega
          </legend>

          <div className={styles.row}>
            <LrrTextInput
              id="co-nombre"
              label="Nombre completo *"
              required
              placeholder="Tu nombre completo"
              value={formData.nombre}
              onChange={(v) => updateField('nombre', v)}
            />
            <LrrTextInput
              id="co-telefono"
              label="Teléfono / WhatsApp *"
              type="tel"
              required
              placeholder="Ej: 3001234567"
              value={formData.telefono}
              onChange={(v) => updateField('telefono', v)}
            />
          </div>

          <LrrTextInput
            id="co-correo"
            label="Correo electrónico (opcional)"
            type="email"
            placeholder="Ej: tucorreo@gmail.com"
            hint="Si lo ingresas, te enviaremos el resumen de confirmación."
            value={formData.correo}
            onChange={(v) => updateField('correo', v)}
            autoComplete="email"
          />

          <div className={styles.row}>
            <LrrTextInput
              id="co-ciudad"
              label="Ciudad *"
              required
              placeholder="Ej: Bogotá"
              value={formData.ciudad}
              onChange={(v) => updateField('ciudad', v)}
            />
            <LrrTextInput
              id="co-departamento"
              label="Departamento *"
              required
              placeholder="Ej: Cundinamarca"
              value={formData.departamento}
              onChange={(v) => updateField('departamento', v)}
            />
          </div>

          <div className={styles.row}>
            <LrrTextInput
              id="co-barrio"
              label="Barrio *"
              required
              placeholder="Ej: El Campín"
              value={formData.barrio}
              onChange={(v) => updateField('barrio', v)}
            />
            <LrrTextInput
              id="co-direccion"
              label="Dirección *"
              required
              placeholder="Ej: Calle 45 #12-34"
              value={formData.direccion}
              onChange={(v) => updateField('direccion', v)}
            />
          </div>

          <div className={styles.row}>
            <LrrTextInput
              id="co-casa"
              label="Casa / Apartamento"
              placeholder="Ej: Apto 301"
              value={formData.casa}
              onChange={(v) => updateField('casa', v)}
            />
            <LrrTextInput
              id="co-conjunto"
              label="Nombre del conjunto"
              placeholder="Si aplica"
              value={formData.conjunto}
              onChange={(v) => updateField('conjunto', v)}
            />
          </div>

          <LrrTextArea
            id="co-nota"
            label="Nota adicional"
            placeholder="Indicaciones para la entrega (opcional)"
            value={formData.nota}
            onChange={(v) => updateField('nota', v)}
            rows={2}
          />
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <MapPin size={15} /> Zona de envío — Bogotá *
          </legend>
          <LrrSelect
            id="co-zona"
            value={formData.zona_envio}
            onChange={(v) => updateField('zona_envio', v)}
            options={zoneOptions}
            placeholder="— Selecciona tu zona —"
            searchable={false}
          />
          {hasFreeShipping ? (
            <p className={styles.hint} style={{ color: 'var(--color-success)', fontWeight: 700 }}>
              ¡Tu pedido supera {fmtCOP(freeShippingThreshold)} COP y cuenta con envío GRATIS en Bogotá!
            </p>
          ) : (
            <p className={styles.hint}>
              Envío gratis desde {fmtCOP(freeShippingThreshold)} COP (te faltan{' '}
              {fmtCOP(freeShippingRemaining)} COP). De lo contrario, el costo de envío se coordina por WhatsApp.
            </p>
          )}
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CreditCard size={15} /> Medio de pago *
          </legend>
          <div className={styles.paymentGrid}>
            {PAYMENT_METHODS.map((m) => {
              const Icon = PAYMENT_ICON[m.value]
              const isSelected = formData.pago === m.value
              return (
                <label
                  key={m.value}
                  className={`${styles.paymentOption} ${isSelected ? styles.paymentActive : ''}`}
                  htmlFor={`pago-${layout}-${m.value}`}
                >
                  <input
                    id={`pago-${layout}-${m.value}`}
                    type="radio"
                    name={`pago-${layout}`}
                    value={m.value}
                    checked={isSelected}
                    onChange={() => updateField('pago', m.value)}
                    style={{ display: 'none' }}
                  />
                  <span style={{ color: isSelected ? 'var(--color-primary)' : 'var(--text-tertiary)', display: 'inline-flex' }}>
                    <Icon size={18} />
                  </span>
                  <span className={styles.payLabel}>{m.label}</span>
                </label>
              )
            })}
          </div>
          {formData.pago !== 'CONTRA_ENTREGA' ? (
            <div className={styles.payInfo}>
              <p>
                Transfiere <strong className="tabular-nums">{fmtCOP(total)}</strong> a:
              </p>
              <p className={styles.payAccount}>
                Nequi / Daviplata / Bre-B: <strong>{PAYMENT_ACCOUNT}</strong>
              </p>
              <p style={{ fontSize: '0.8rem', marginTop: '4px', opacity: 0.85 }}>
                Se solicitará el comprobante por WhatsApp al confirmar.
              </p>
            </div>
          ) : (
            <div className={styles.payInfo}>
              <p>Pagarás en efectivo cuando el mensajero entregue tu pedido.</p>
            </div>
          )}
        </fieldset>
      </form>

      <div className="lrr-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <p className={styles.summaryTitle} style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
          <Package size={15} color="var(--color-primary)" /> Resumen del pedido
        </p>
        <div className={styles.summaryItems}>
          {items.map((item) => (
            <div key={item.id} className={styles.summaryItem}>
              <span>
                {item.nombre}
                {item.tamano ? ` (${item.tamano})` : ''} ×{item.qty}
              </span>
              <span className="tabular-nums">{fmtCOP(item.precio * item.qty)}</span>
            </div>
          ))}
        </div>
        {discount > 0 && (
          <div className={styles.summaryRow}>
            <span>Descuento</span>
            <span className="tabular-nums" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
              -{fmtCOP(discount)}
            </span>
          </div>
        )}
        <div className={styles.summaryRow}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Truck size={14} /> Envío
          </span>
          {hasFreeShipping ? (
            <span style={{ color: 'var(--color-success)', fontWeight: 800 }}>GRATIS</span>
          ) : (
            <span className={styles.shippingNote}>A convenir</span>
          )}
        </div>
        <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
          <span>Total a pagar</span>
          <span className="tabular-nums">
            {hasFreeShipping ? `${fmtCOP(total)} COP` : `${fmtCOP(total)} + envío`}
          </span>
        </div>

        <LrrButton
          type="submit"
          form={layout === 'page' ? 'checkout-page-form' : 'checkout-form'}
          size="lg"
          fullWidth
          loading={loading}
          disabled={items.length === 0}
          leftIcon={<CheckCircle2 size={18} />}
          style={{ marginTop: '6px' }}
        >
          {loading ? 'Procesando pedido...' : `Confirmar pedido · ${fmtCOP(total)}`}
        </LrrButton>
      </div>
    </div>
  )
}
