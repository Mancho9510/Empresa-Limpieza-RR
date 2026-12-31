'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  TrendingUp,
  Calculator,
  Package,
  DollarSign,
  Wallet,
  Check,
  X,
  Pencil,
  AlertCircle,
} from 'lucide-react'
import {
  fetchRentabilidad,
  fetchProductos,
  postProductoAccion,
  type RentabilidadAPI,
  type ProductoAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrCard,
  LrrStatCard,
  LrrBadge,
  LrrSectionHeader,
  LrrSearchInput,
  LrrSelect,
  LrrNumberInput,
  LrrEmptyState,
  LrrTable,
  useToast,
} from '@/components/ui'
import { fmtCOP } from '@/lib/utils/format'
import styles from './rentabilidad.module.css'

export default function AdminRentabilidadClient() {
  const [data, setData] = useState<RentabilidadAPI | null>(null)
  const [productosBase, setProductosBase] = useState<ProductoAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [mesSel, setMesSel] = useState<string>(new Date().toISOString().slice(0, 7))
  const [searchProd, setSearchProd] = useState('')
  const [catSel, setCatSel] = useState('')
  const [catMap, setCatMap] = useState<Record<string, string>>({})
  const { toast } = useToast()

  const [editingCost, setEditingCost] = useState<string | null>(null)
  const [tempCost, setTempCost] = useState<number>(0)

  const [simuladorActivo, setSimuladorActivo] = useState(false)
  const [simProductoId, setSimProductoId] = useState<string>('')
  const [simGananciaPct, setSimGananciaPct] = useState<number>(30)
  const [simCostoEdit, setSimCostoEdit] = useState<number>(0)
  const [updatingSim, setUpdatingSim] = useState(false)

  useEffect(() => {
    fetchProductos()
      .then((res) => {
        if (res.ok) {
          setProductosBase(res.data)
          const cmap: Record<string, string> = {}
          res.data.forEach((p) => {
            cmap[p.id] = p.categoria || ''
          })
          setCatMap(cmap)
        }
      })
      .catch(() => {})
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchRentabilidad({ mes: mesSel })
      if (res.ok) setData(res.data)
    } catch {
      toast('Error al cargar datos financieros', 'error')
    }
    setLoading(false)
  }, [mesSel, toast])

  useEffect(() => {
    let cancelled = false
    fetchRentabilidad({ mes: mesSel })
      .then((res) => {
        if (!cancelled && res.ok) setData(res.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error al cargar datos financieros', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [mesSel, toast])

  const handleUpdateCost = async (prodId: string, nuevoCosto: number) => {
    try {
      const prod = productosBase.find((p) => p.id === prodId)
      if (!prod) {
        toast('Producto no encontrado', 'error')
        return
      }

      const res = await postProductoAccion('actualizar_costo', {
        id: prod.id,
        costo: nuevoCosto,
      })

      if (res.ok) {
        toast('Costo operativo actualizado para futuros pedidos', 'success')
        setEditingCost(null)
        setProductosBase((prev) =>
          prev.map((p) => (p.id === prod.id ? { ...p, costo: nuevoCosto } : p))
        )
        await loadData()
      } else {
        toast('No se pudo actualizar el costo (requiere SuperAdmin)', 'error')
      }
    } catch {
      toast('Error de red', 'error')
    }
  }

  const filteredProducts = useMemo(() => {
    if (!data?.productosVendidos) return []
    return data.productosVendidos.filter((p) => {
      const matchedSearch = p.nombre.toLowerCase().includes(searchProd.toLowerCase())
      const pCat = catMap[p.id] || ''
      const matchedCat = catSel ? pCat === catSel : true
      return matchedSearch && matchedCat
    })
  }, [data, searchProd, catSel, catMap])

  const fStats = useMemo(() => {
    let fIng = 0
    let fCost = 0
    let fQty = 0
    filteredProducts.forEach((p) => {
      let cOp = p.costoOp
      if (!cOp || cOp === 0) {
        const pb = productosBase.find((b) => String(b.id) === String(p.id))
        if (pb && pb.costo > 0) cOp = pb.costo * p.qty
      }
      fIng += p.ingresoBruto
      fCost += cOp
      fQty += p.qty
    })
    const fGan = fIng - fCost
    const fMarg = fIng > 0 ? (fGan / fIng) * 100 : 0
    return { fIng, fCost, fGan, fMarg, fQty }
  }, [filteredProducts, productosBase])

  const categoryOptions = [
    { value: '', label: 'Todas las Categorías' },
    ...Array.from(new Set(Object.values(catMap).filter(Boolean))).map((c) => ({
      value: c,
      label: c,
    })),
  ]

  const simProductOptions = productosBase.map((p) => ({
    value: p.id,
    label: `${p.nombre}${p.tamano ? ` (${p.tamano})` : ''}`,
    subtitle: p.categoria || undefined,
    badge: fmtCOP(p.precio),
  }))

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Rentabilidad Detallada"
        subtitle="Márgenes reales, costos históricos y simulador de precios"
        icon={<TrendingUp size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <LrrButton
              variant={simuladorActivo ? 'primary' : 'secondary'}
              size="sm"
              leftIcon={<Calculator size={15} />}
              onClick={() => setSimuladorActivo(!simuladorActivo)}
            >
              {simuladorActivo ? 'Ocultar Simulador' : 'Simulador de Márgenes'}
            </LrrButton>
            <input
              type="month"
              value={mesSel}
              onChange={(e) => setMesSel(e.target.value)}
              className="form-input"
              style={{ width: 'auto', minHeight: '38px', padding: '6px 12px' }}
              aria-label="Seleccionar mes"
            />
          </div>
        }
      />

      {simuladorActivo && (
        <LrrCard variant="highlight" padding="22px" style={{ marginBottom: '24px' }}>
          <h3 style={{ margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calculator size={18} color="var(--color-primary)" /> Simulador de Rentabilidad por Producto
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.86rem' }}>
            Selecciona un producto para revisar su costo real operativo, define tu margen deseado y aplica el precio sugerido.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '640px' }}>
            <LrrSelect
              label="Producto"
              value={simProductoId}
              placeholder="-- Elige un producto --"
              options={simProductOptions}
              onChange={(newId) => {
                setSimProductoId(newId)
                const prod = productosBase.find((p) => String(p.id) === String(newId))
                setSimCostoEdit(prod?.costo || 0)
              }}
            />

            {(() => {
              const pSim = productosBase.find((p) => String(p.id) === String(simProductoId))
              if (!pSim) return null

              const marginDecimal = simGananciaPct / 100
              const safeMargin = marginDecimal >= 1 ? 0.99 : Math.max(0, marginDecimal)
              const suggestedPrice =
                simCostoEdit > 0 ? Math.round(simCostoEdit / (1 - safeMargin)) : 0
              const projectedProfit = suggestedPrice - simCostoEdit

              return (
                <LrrCard
                  variant="subtle"
                  padding="16px"
                  style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '12px',
                      alignItems: 'end',
                    }}
                  >
                    <LrrNumberInput
                      label="Costo Operativo Real"
                      unit="COP"
                      allowZeroDisplay
                      value={simCostoEdit}
                      onChange={(v) => setSimCostoEdit(Number(v || 0))}
                    />
                    <div>
                      <span className="form-label">Precio Actual</span>
                      <div
                        className="tabular-nums"
                        style={{ fontWeight: 800, fontSize: '1.18rem', padding: '8px 0' }}
                      >
                        {fmtCOP(pSim.precio)}
                      </div>
                    </div>
                    <LrrNumberInput
                      label="Margen Deseado"
                      unit="%"
                      max={95}
                      allowZeroDisplay
                      value={simGananciaPct}
                      onChange={(v) => setSimGananciaPct(Number(v || 0))}
                    />
                  </div>

                  <div
                    style={{
                      borderTop: '1px solid var(--border-default)',
                      paddingTop: '14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 700 }}>
                        Nuevo Precio Sugerido
                      </span>
                      <p
                        className="tabular-nums"
                        style={{ fontWeight: 800, fontSize: '1.5rem', color: 'var(--color-primary)', margin: '2px 0' }}
                      >
                        {simCostoEdit > 0 ? fmtCOP(suggestedPrice) : 'Ingresa un costo'}
                      </p>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                        Ganancia neta proyectada:{' '}
                        <strong className={`${styles.successText} tabular-nums`}>{fmtCOP(projectedProfit)}</strong>
                      </span>
                    </div>

                    <LrrButton
                      loading={updatingSim}
                      disabled={suggestedPrice <= 0}
                      leftIcon={<Check size={16} />}
                      onClick={async () => {
                        setUpdatingSim(true)
                        try {
                          const tasks = [
                            postProductoAccion('actualizar_precio', {
                              id: pSim.id,
                              precio: suggestedPrice,
                            }),
                          ]
                          if (simCostoEdit !== pSim.costo) {
                            tasks.push(
                              postProductoAccion('actualizar_costo', {
                                id: pSim.id,
                                costo: simCostoEdit,
                              })
                            )
                          }
                          const results = await Promise.all(tasks)
                          if (results.every((r) => r.ok)) {
                            toast('Precio y Costo guardados', 'success')
                            setProductosBase((prev) =>
                              prev.map((p) =>
                                p.id === pSim.id
                                  ? { ...p, precio: suggestedPrice, costo: simCostoEdit }
                                  : p
                              )
                            )
                          } else {
                            toast('Error al guardar cambios', 'error')
                          }
                        } catch {
                          toast('Error de red', 'error')
                        }
                        setUpdatingSim(false)
                      }}
                    >
                      Aplicar Ajustes
                    </LrrButton>
                  </div>
                </LrrCard>
              )
            })()}
          </div>
        </LrrCard>
      )}

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : data ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className={styles.stats} style={{ marginBottom: 0 }}>
            <LrrStatCard
              label={`Pedidos (${mesSel})`}
              value={data.totalPedidos}
              icon={<Package size={16} />}
              accent="primary"
            />
            <LrrStatCard
              label="Ingresos Brutos"
              value={fmtCOP(data.totalIngresos)}
              icon={<DollarSign size={16} />}
              accent="info"
            />
            <LrrStatCard
              label="Inversión OP (Costos)"
              value={fmtCOP(data.totalCostos)}
              icon={<AlertCircle size={16} />}
              accent="danger"
            />
            <LrrStatCard
              label="Ganancia Real Neta"
              value={fmtCOP(fStats.fGan)}
              subtitle={`Margen: ${fStats.fMarg.toFixed(1)}%`}
              icon={<Wallet size={16} />}
              accent="success"
            />
          </div>

          <LrrCard padding="20px">
            <div className={styles.filtersRow}>
              <h3 style={{ margin: 0 }}>Desglose de Productos Vendidos</h3>
              <div className="actions-grid-mobile">
                <div style={{ minWidth: '180px' }}>
                  <LrrSelect
                    compact
                    searchable={false}
                    value={catSel}
                    onChange={setCatSel}
                    options={categoryOptions}
                    ariaLabel="Filtrar categoría"
                  />
                </div>
                <LrrSearchInput
                  value={searchProd}
                  onChange={setSearchProd}
                  placeholder="Filtrar por nombre..."
                  compact
                />
              </div>
            </div>

            {(searchProd || catSel) && (
              <div className={styles.filteredStatsRow}>
                Estadísticas Filtradas: Vendidos <strong className="tabular-nums">{fStats.fQty}</strong> ·
                Ingresos <strong className="tabular-nums">{fmtCOP(fStats.fIng)}</strong> · Costos{' '}
                <strong className={`${styles.dangerText} tabular-nums`}>{fmtCOP(fStats.fCost)}</strong> · Ganancia{' '}
                <strong className={`${styles.successText} tabular-nums`}>
                  {fmtCOP(fStats.fGan)} ({fStats.fMarg.toFixed(1)}%)
                </strong>
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <LrrEmptyState
                icon={<TrendingUp size={26} />}
                title="Sin resultados para este período"
                description="Prueba seleccionando otro mes o limpiando los filtros."
              />
            ) : (
              <LrrTable
                containerClassName={styles.tableWrapper}
                tableClassName={styles.table}
                style={{ boxShadow: 'none' }}
              >
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th align="center">Vendidos</th>
                      <th align="right">Ingresos Brutos</th>
                      <th align="right">Costos (Histórico)</th>
                      <th align="right">Costo Unit. (BD)</th>
                      <th align="right">Ganancia Neta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => {
                      const pBase = productosBase.find((pb) => String(pb.id) === String(p.id))
                      let cOpReal = p.costoOp
                      let usadoCostoBase = false
                      if ((!cOpReal || cOpReal === 0) && pBase && pBase.costo > 0) {
                        cOpReal = pBase.costo * p.qty
                        usadoCostoBase = true
                      }

                      const gNeta = p.ingresoBruto - cOpReal
                      const margenPct = p.ingresoBruto > 0 ? (gNeta / p.ingresoBruto) * 100 : 0

                      return (
                        <tr key={`${p.id}-${p.tamano}`}>
                          <td>
                            <strong>{p.nombre}</strong>{' '}
                            {p.tamano && <span className={styles.tamano}>— {p.tamano}</span>}
                          </td>
                          <td>{catMap[p.id] || 'General'}</td>
                          <td align="center" className="tabular-nums">
                            {p.qty}
                          </td>
                          <td align="right" className="tabular-nums">
                            {fmtCOP(p.ingresoBruto)}
                          </td>
                          <td align="right" className={`${styles.dangerText} tabular-nums`}>
                            {fmtCOP(cOpReal)}
                            {usadoCostoBase && <span title="Costo deducido del actual en BD"> *</span>}
                          </td>
                          <td align="right">
                            {editingCost === p.id ? (
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px', alignItems: 'center' }}>
                                <input
                                  type="number"
                                  step="any"
                                  value={tempCost}
                                  onChange={(e) => setTempCost(Number(e.target.value))}
                                  className={`${styles.costoInput} tabular-nums`}
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => handleUpdateCost(p.id, tempCost)}
                                  aria-label="Guardar costo"
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => setEditingCost(null)}
                                  aria-label="Cancelar"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                <span className="tabular-nums">
                                  {pBase?.costo ? fmtCOP(pBase.costo) : '$0'}
                                </span>
                                <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => {
                                    setEditingCost(p.id)
                                    setTempCost(pBase?.costo || 0)
                                  }}
                                  aria-label="Editar costo unitario"
                                >
                                  <Pencil size={12} />
                                </button>
                              </div>
                            )}
                          </td>
                          <td align="right">
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
                              <strong className={`${styles.successText} tabular-nums`}>{fmtCOP(gNeta)}</strong>
                              <LrrBadge variant={margenPct < 30 ? 'warning' : 'success'}>
                                <span className="tabular-nums">{margenPct.toFixed(1)}%</span>
                              </LrrBadge>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
              </LrrTable>
            )}
          </LrrCard>
        </div>
      ) : null}
    </div>
  )
}
