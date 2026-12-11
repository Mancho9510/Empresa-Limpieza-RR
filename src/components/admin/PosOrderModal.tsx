'use client'

import { useState, useEffect, useMemo } from 'react'
import Image from 'next/image'
import {
  ShoppingBag,
  UserCheck,
  UserPlus,
  Plus,
  Minus,
  Trash2,
  Package,
  Tag,
  CheckCircle2,
  X,
  Truck,
} from 'lucide-react'
import {
  fetchClientes,
  fetchProductos,
  postPedidoManual,
  validarCupon,
  type ClienteAPI,
  type ProductoAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrModal,
  LrrSelect,
  LrrSearchInput,
  LrrTextInput,
  LrrTextArea,
  LrrNumberInput,
  LrrBadge,
  useToast,
} from '@/components/ui'
import {
  DEFAULT_CITY,
  DEFAULT_DEPARTMENT,
  FREE_SHIPPING_THRESHOLD,
} from '@/lib/config/brand'
import {
  PAYMENT_METHODS,
  SHIPPING_FLOW_STEPS,
  SHIPPING_ZONES_BOGOTA,
} from '@/lib/constants/orders'
import { fmtCOP } from '@/lib/utils/format'
import styles from './PosOrderModal.module.css'

interface PosOrderModalProps {
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
  initialClientPhone?: string
}

interface PosCartItem {
  id: string
  nombre: string
  tamano: string
  precio: number
  qty: number
  emoji: string
  stock: number | null
}

export default function PosOrderModal(props: PosOrderModalProps) {
  if (!props.isOpen) return null
  return <PosOrderModalInner key={props.initialClientPhone || 'pos'} {...props} />
}

function PosOrderModalInner({
  isOpen,
  onClose,
  onCreated,
  initialClientPhone,
}: PosOrderModalProps) {
  const { toast } = useToast()

  const [clientes, setClientes] = useState<ClienteAPI[]>([])
  const [productos, setProductos] = useState<ProductoAPI[]>([])
  const [loadingCatalog, setLoadingCatalog] = useState(true)

  const [clientMode, setClientMode] = useState<'existing' | 'new'>('existing')
  const [selectedClientPhone, setSelectedClientPhone] = useState(initialClientPhone || '')

  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState(initialClientPhone || '')
  const [ciudad, setCiudad] = useState(DEFAULT_CITY)
  const [barrio, setBarrio] = useState('')
  const [direccion, setDireccion] = useState('')
  const [casa, setCasa] = useState('')
  const [zonaEnvio, setZonaEnvio] = useState<string>(SHIPPING_ZONES_BOGOTA[0])
  const [pago, setPago] = useState('NEQUI')
  const [estadoPago, setEstadoPago] = useState<'PENDIENTE' | 'PAGADO'>('PAGADO')
  const [estadoEnvio, setEstadoEnvio] = useState<string>('Recibido')
  const [nota, setNota] = useState('')

  const [prodSearch, setProdSearch] = useState('')
  const [posItems, setPosItems] = useState<PosCartItem[]>([])
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string
    type: 'pct' | 'fixed'
    value: number
    label: string
  } | null>(null)
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [costoEnvio, setCostoEnvio] = useState<number>(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchClientes().catch(() => ({ ok: false, data: [] as ClienteAPI[] })),
      fetchProductos().catch(() => ({ ok: false, data: [] as ProductoAPI[] })),
    ])
      .then(([cliRes, prodRes]) => {
        if (cancelled) return
        if (cliRes.ok) {
          setClientes(cliRes.data)
          if (initialClientPhone) {
            const match = cliRes.data.find((c) => c.telefono === initialClientPhone)
            if (match) {
              setSelectedClientPhone(match.telefono)
              setNombre(match.nombre || '')
              setTelefono(match.telefono || '')
              setCiudad(match.ciudad || DEFAULT_CITY)
              setBarrio(match.barrio || '')
              setDireccion(match.direccion || '')
            } else {
              setClientMode('new')
            }
          }
        }
        if (prodRes.ok) setProductos(prodRes.data)
      })
      .finally(() => {
        if (!cancelled) setLoadingCatalog(false)
      })

    return () => {
      cancelled = true
    }
  }, [initialClientPhone])

  const handleSelectClient = (phone: string) => {
    setSelectedClientPhone(phone)
    const found = clientes.find((c) => c.telefono === phone)
    if (found) {
      setNombre(found.nombre || '')
      setTelefono(found.telefono || '')
      setCiudad(found.ciudad || DEFAULT_CITY)
      setBarrio(found.barrio || '')
      setDireccion(found.direccion || '')
    }
  }

  const filteredProductos = useMemo(() => {
    const q = prodSearch.trim().toLowerCase()
    return productos
      .filter((p) => {
        if (!q) return true
        return (
          p.nombre.toLowerCase().includes(q) ||
          (p.categoria || '').toLowerCase().includes(q) ||
          (p.tamano || '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const outA = a.stock !== null && a.stock <= 0
        const outB = b.stock !== null && b.stock <= 0
        if (outA !== outB) return outA ? 1 : -1
        return a.nombre.localeCompare(b.nombre)
      })
  }, [productos, prodSearch])

  const addProduct = (p: ProductoAPI) => {
    if (p.stock !== null && p.stock !== undefined && p.stock <= 0) {
      toast(`${p.nombre} está agotado`, 'warning')
      return
    }
    setPosItems((prev) => {
      const existing = prev.find((i) => i.id === p.id)
      if (existing) {
        if (p.stock !== null && p.stock !== undefined && existing.qty >= p.stock) {
          toast(`Stock máximo (${p.stock}) alcanzado para ${p.nombre}`, 'warning')
          return prev
        }
        return prev.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i))
      }
      return [
        ...prev,
        {
          id: p.id,
          nombre: p.nombre,
          tamano: p.tamano || '',
          precio: Number(p.precio),
          qty: 1,
          emoji: p.emoji || '',
          stock: p.stock,
        },
      ]
    })
  }

  const updateItemQty = (id: string, nextQty: number) => {
    if (nextQty <= 0) {
      setPosItems((prev) => prev.filter((i) => i.id !== id))
      return
    }
    setPosItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i
        if (i.stock !== null && i.stock !== undefined && nextQty > i.stock) {
          toast(`Stock máximo (${i.stock}) alcanzado`, 'warning')
          return i
        }
        return { ...i, qty: nextQty }
      })
    )
  }

  const subtotal = posItems.reduce((sum, item) => sum + item.precio * item.qty, 0)
  const discount = appliedCoupon
    ? appliedCoupon.type === 'pct'
      ? Math.round(subtotal * (appliedCoupon.value / 100))
      : Math.min(subtotal, appliedCoupon.value)
    : 0
  const afterDiscount = Math.max(0, subtotal - discount)
  const qualifiesFreeShipping = afterDiscount >= FREE_SHIPPING_THRESHOLD
  const total = afterDiscount + Number(costoEnvio || 0)

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return
    setApplyingCoupon(true)
    try {
      const res = await validarCupon(couponCode.trim())
      if (res.ok && res.cupon) {
        setAppliedCoupon(res.cupon)
        toast(`Cupón aplicado: ${res.cupon.label}`, 'success')
        setCouponCode('')
      } else {
        toast(res.error || 'Cupón inválido', 'error')
      }
    } catch {
      toast('Error al validar cupón', 'error')
    }
    setApplyingCoupon(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (posItems.length === 0) {
      toast('Agrega al menos un producto al pedido', 'warning')
      return
    }
    const cleanPhone = telefono.replace(/\D/g, '')
    if (cleanPhone.length < 7) {
      toast('Ingresa un teléfono válido (mínimo 7 dígitos)', 'warning')
      return
    }
    if (!nombre.trim() || !barrio.trim() || !direccion.trim()) {
      toast('Completa nombre, barrio y dirección del cliente', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const res = await postPedidoManual({
        nombre: nombre.trim(),
        telefono: cleanPhone,
        ciudad: ciudad.trim() || DEFAULT_CITY,
        departamento: DEFAULT_DEPARTMENT,
        barrio: barrio.trim(),
        direccion: direccion.trim(),
        casa: casa.trim(),
        conjunto: '',
        nota: nota.trim() ? `[POS Admin] ${nota.trim()}` : '[POS Admin]',
        cupon: appliedCoupon?.code || '',
        descuento: discount,
        pago,
        zona_envio: zonaEnvio,
        costo_envio: Number(costoEnvio || 0),
        subtotal,
        total,
        estado_pago: estadoPago,
        estado_envio: estadoEnvio,
        productos_json: posItems.map((i) => ({
          id: String(i.id),
          nombre: i.nombre,
          tamano: i.tamano,
          precio: Number(i.precio),
          qty: Number(i.qty),
          emoji: i.emoji,
        })),
      })

      if (res.ok) {
        toast(`Pedido #${String(res.id || '').padStart(5, '0')} registrado con éxito`, 'success')
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        onCreated()
        onClose()
      } else {
        toast(res.error || 'Error al crear pedido', 'error')
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error de red', 'error')
    }
    setSubmitting(false)
  }

  const clientOptions = clientes.map((c) => ({
    value: c.telefono,
    label: c.nombre || c.telefono,
    subtitle: `${c.telefono} · ${c.barrio || c.ciudad}`,
    badge: `${c.total_pedidos} ped.`,
  }))

  return (
    <LrrModal
      isOpen={isOpen}
      onClose={onClose}
      title="Nuevo Pedido Instantáneo (POS)"
      subtitle="Registra ventas de WhatsApp o teléfono descontando stock y sumando al cliente"
      icon={<ShoppingBag size={18} />}
      maxWidth="960px"
      footer={
        <>
          <LrrButton variant="secondary" size="sm" onClick={onClose}>
            Cancelar
          </LrrButton>
          <LrrButton
            type="submit"
            form="pos-order-form"
            size="md"
            loading={submitting}
            disabled={posItems.length === 0}
            leftIcon={<CheckCircle2 size={16} />}
          >
            Registrar Pedido · {fmtCOP(total)}
          </LrrButton>
        </>
      }
    >
      <form id="pos-order-form" onSubmit={handleSubmit} className={styles.grid}>
        {/* Columna Izquierda: Cliente y Pago */}
        <div className={styles.col}>
          <div className={styles.modeSwitch}>
            <button
              type="button"
              className={`${styles.modeBtn} ${clientMode === 'existing' ? styles.modeBtnActive : ''}`}
              onClick={() => setClientMode('existing')}
            >
              <UserCheck size={14} /> Cliente existente
            </button>
            <button
              type="button"
              className={`${styles.modeBtn} ${clientMode === 'new' ? styles.modeBtnActive : ''}`}
              onClick={() => {
                setClientMode('new')
                setSelectedClientPhone('')
                setNombre('')
                setTelefono('')
                setBarrio('')
                setDireccion('')
                setCasa('')
              }}
            >
              <UserPlus size={14} /> Cliente nuevo
            </button>
          </div>

          {clientMode === 'existing' && (
            <LrrSelect
              label="Buscar cliente registrado"
              placeholder={loadingCatalog ? 'Cargando clientes...' : 'Buscar por nombre, teléfono o barrio...'}
              value={selectedClientPhone}
              onChange={handleSelectClient}
              options={clientOptions}
              searchable
            />
          )}

          <div className={styles.twoFields}>
            <LrrTextInput
              label="Nombre *"
              required
              value={nombre}
              onChange={setNombre}
              placeholder="Nombre completo"
            />
            <LrrTextInput
              label="Teléfono / WhatsApp *"
              required
              type="tel"
              value={telefono}
              onChange={setTelefono}
              placeholder="3001234567"
            />
          </div>

          <div className={styles.twoFields}>
            <LrrTextInput
              label="Barrio *"
              required
              value={barrio}
              onChange={setBarrio}
              placeholder="Ej: Chapinero"
            />
            <LrrTextInput
              label="Ciudad *"
              required
              value={ciudad}
              onChange={setCiudad}
            />
          </div>

          <div className={styles.twoFields}>
            <LrrTextInput
              label="Dirección *"
              required
              value={direccion}
              onChange={setDireccion}
              placeholder="Calle / Carrera #..."
            />
            <LrrTextInput
              label="Apto / Casa"
              value={casa}
              onChange={setCasa}
              placeholder="Opcional"
            />
          </div>

          <LrrSelect
            label="Zona de envío"
            searchable={false}
            value={zonaEnvio}
            onChange={setZonaEnvio}
            options={SHIPPING_ZONES_BOGOTA.map((z) => ({ value: z, label: z }))}
          />

          <div className={styles.threeFields}>
            <LrrSelect
              label="Medio de pago"
              searchable={false}
              value={pago}
              onChange={setPago}
              options={PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.shortLabel }))}
            />
            <LrrSelect
              label="Estado de pago"
              searchable={false}
              value={estadoPago}
              onChange={(v) => setEstadoPago(v as 'PENDIENTE' | 'PAGADO')}
              options={[
                { value: 'PAGADO', label: 'PAGADO' },
                { value: 'PENDIENTE', label: 'PENDIENTE' },
              ]}
            />
            <LrrSelect
              label="Estado de envío"
              searchable={false}
              value={estadoEnvio}
              onChange={setEstadoEnvio}
              options={SHIPPING_FLOW_STEPS.map((s) => ({ value: s.key, label: s.key }))}
            />
          </div>

          <LrrTextArea
            label="Nota interna"
            rows={2}
            value={nota}
            onChange={setNota}
            placeholder="Ej: Cliente pide entrega en portería"
          />
        </div>

        {/* Columna Derecha: Catálogo y Carrito POS */}
        <div className={styles.col}>
          <LrrSearchInput
            value={prodSearch}
            onChange={setProdSearch}
            placeholder="Buscar producto por nombre o categoría..."
            compact
          />

          <div className={styles.catalogBox}>
            {loadingCatalog ? (
              <p className={styles.hintCenter}>Cargando productos...</p>
            ) : filteredProductos.length === 0 ? (
              <p className={styles.hintCenter}>Sin productos coincidentes</p>
            ) : (
              filteredProductos.map((p) => {
                const isOut = p.stock !== null && p.stock !== undefined && p.stock <= 0
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => addProduct(p)}
                    className={`${styles.catalogRow} ${isOut ? styles.catalogRowDisabled : ''}`}
                  >
                    <div className={styles.catalogImg}>
                      {p.imagen ? (
                        <Image
                          src={p.imagen}
                          alt={p.nombre}
                          fill
                          style={{ objectFit: 'contain', padding: '2px' }}
                          sizes="36px"
                        />
                      ) : (
                        <Package size={16} color="var(--color-primary)" />
                      )}
                    </div>
                    <div className={styles.catalogInfo}>
                      <strong>{p.nombre}</strong>
                      <span>
                        {p.tamano || p.categoria || 'General'} ·{' '}
                        {isOut ? 'Agotado' : p.stock !== null ? `Stock: ${p.stock}` : 'Stock ∞'}
                      </span>
                    </div>
                    <span className={`${styles.catalogPrice} tabular-nums`}>
                      {fmtCOP(p.precio)}
                    </span>
                    <span className={styles.catalogAdd}>
                      <Plus size={14} />
                    </span>
                  </button>
                )
              })
            )}
          </div>

          <div className={styles.cartBox}>
            <div className={styles.cartHeader}>
              <strong>Productos seleccionados ({posItems.reduce((s, i) => s + i.qty, 0)})</strong>
              {qualifiesFreeShipping && (
                <LrrBadge variant="success" icon={<Truck size={11} />}>
                  Envío gratis ≥ $60.000
                </LrrBadge>
              )}
            </div>

            {posItems.length === 0 ? (
              <p className={styles.hintCenter}>Haz clic en un producto arriba para agregarlo</p>
            ) : (
              <div className={styles.cartList}>
                {posItems.map((item) => (
                  <div key={item.id} className={styles.cartRow}>
                    <div className={styles.cartItemInfo}>
                      <strong>{item.nombre}</strong>
                      <span className="tabular-nums">{fmtCOP(item.precio)} c/u</span>
                    </div>
                    <div className={styles.qtyGroup}>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateItemQty(item.id, item.qty - 1)}
                        aria-label="Restar"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="tabular-nums" style={{ minWidth: '18px', textAlign: 'center', fontWeight: 700, fontSize: '0.82rem' }}>
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateItemQty(item.id, item.qty + 1)}
                        aria-label="Sumar"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <span className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.84rem', minWidth: '72px', textAlign: 'right' }}>
                      {fmtCOP(item.precio * item.qty)}
                    </span>
                    <button
                      type="button"
                      className={styles.removeItemBtn}
                      onClick={() => updateItemQty(item.id, 0)}
                      aria-label="Quitar"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.extrasRow}>
              {appliedCoupon ? (
                <div className={styles.couponTag}>
                  <Tag size={13} />
                  <span>{appliedCoupon.code} ({appliedCoupon.label})</span>
                  <button
                    type="button"
                    onClick={() => setAppliedCoupon(null)}
                    aria-label="Quitar cupón"
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <div className={styles.couponBar}>
                  <input
                    type="text"
                    placeholder="Cupón opcional"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="form-input"
                    style={{ minHeight: '36px', padding: '6px 10px', fontSize: '0.82rem' }}
                  />
                  <LrrButton
                    variant="secondary"
                    size="sm"
                    loading={applyingCoupon}
                    onClick={handleApplyCoupon}
                  >
                    Aplicar
                  </LrrButton>
                </div>
              )}

              <div style={{ width: '150px' }}>
                <LrrNumberInput
                  label="Costo envío"
                  unit="COP"
                  allowZeroDisplay
                  value={costoEnvio}
                  onChange={(v) => setCostoEnvio(Number(v || 0))}
                />
              </div>
            </div>

            <div className={styles.totalsSummary}>
              <div>
                <span>Subtotal</span>
                <span className="tabular-nums">{fmtCOP(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div style={{ color: 'var(--color-success)' }}>
                  <span>Descuento</span>
                  <span className="tabular-nums">-{fmtCOP(discount)}</span>
                </div>
              )}
              <div>
                <span>Envío</span>
                <span className="tabular-nums">
                  {costoEnvio > 0 ? fmtCOP(costoEnvio) : qualifiesFreeShipping ? 'GRATIS' : '$0'}
                </span>
              </div>
              <div className={styles.totalFinal}>
                <span>Total COP</span>
                <span className="tabular-nums">{fmtCOP(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </LrrModal>
  )
}
