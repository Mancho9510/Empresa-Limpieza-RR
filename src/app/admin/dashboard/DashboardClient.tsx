'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  LayoutDashboard,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Receipt,
  Wallet,
  Clock,
  XCircle,
  Calendar,
  ShoppingBag,
  Users,
  AlertTriangle,
  Star,
  MessageSquare,
  CheckCircle2,
  Crown,
  Repeat,
  Sparkles,
  Tag,
  Plus,
  Truck,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import {
  fetchDashboard,
  fetchAdminSummary,
  postAccionPedido,
  type DashboardAPI,
  type AdminSummaryAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrLinkButton,
  LrrCard,
  LrrBadge,
  LrrSectionHeader,
  LrrTabs,
  LrrEmptyState,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import { BRAND_NAME, buildWhatsAppUrl } from '@/lib/config/brand'
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/orders'
import { fmtCOP, fmtDateCO } from '@/lib/utils/format'
import KpiCard from './components/KpiCard'
import TopProductsTable from './components/TopProductsTable'
import TopClientesTable from './components/TopClientesTable'
import styles from './dashboard.module.css'

const SalesChart = dynamic(() => import('./components/SalesChart'), { ssr: false })
const HourlyChart = dynamic(() => import('./components/HourlyChart'), { ssr: false })
const CategoryChart = dynamic(() => import('./components/CategoryChart'), { ssr: false })
const RatingChart = dynamic(() => import('./components/RatingChart'), { ssr: false })

const ESTADO_COLOR: Record<string, string> = {
  Recibido: '#3B82F6',
  'En preparación': '#F59E0B',
  'En camino': '#14B8A6',
  Entregado: '#0D9488',
  Cancelado: '#EF4444',
}

type ProductTab = 'qty' | 'ingresos'

export default function DashboardClient() {
  const [data, setData] = useState<DashboardAPI | null>(null)
  const [summary, setSummary] = useState<AdminSummaryAPI | null>(null)
  const [loading, setLoading] = useState(true)
  const [validatingId, setValidatingId] = useState<number | null>(null)
  const [productTab, setProductTab] = useState<ProductTab>('qty')
  const { toast } = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [dashRes, sumRes] = await Promise.all([
        fetchDashboard(),
        fetchAdminSummary().catch(() => null),
      ])
      if (dashRes.ok) setData(dashRes.data)
      if (sumRes?.ok) setSummary(sumRes.data)
    } catch {
      console.error('Error loading dashboard')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchDashboard(),
      fetchAdminSummary().catch(() => null),
    ])
      .then(([dashRes, sumRes]) => {
        if (cancelled) return
        if (dashRes.ok) setData(dashRes.data)
        if (sumRes?.ok) setSummary(sumRes.data)
      })
      .catch(() => {
        if (!cancelled) console.error('Error loading dashboard')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleValidatePayment = async (pedidoId: number, nombre: string) => {
    setValidatingId(pedidoId)
    try {
      const res = await postAccionPedido('actualizar_estado', {
        id: pedidoId,
        campo: 'estado_pago',
        valor: 'PAGADO',
      })
      if (res.ok) {
        toast(`Pago confirmado para #${String(pedidoId).padStart(5, '0')} (${nombre})`, 'success')
        window.dispatchEvent(new Event('lrr-admin-refresh'))
        await loadData()
      } else {
        toast('No se pudo validar el pago', 'error')
      }
    } catch {
      toast('Error de red al validar pago', 'error')
    }
    setValidatingId(null)
  }

  const totalEstados = data ? Object.values(data.estados).reduce((a, b) => a + b, 0) : 0
  const pendingPayments = summary?.pendingPayments || []

  return (
    <div className={styles.page}>
      <main className={styles.content}>
        <LrrSectionHeader
          title="Dashboard Analítico"
          subtitle="Centro de acción diario y métricas en tiempo real"
          icon={<LayoutDashboard size={20} />}
          actions={
            <div className="actions-grid-mobile">
              <LrrLinkButton href="/admin/pedidos?pos=1" size="sm" leftIcon={<Plus size={15} />}>
                Nuevo Pedido (POS)
              </LrrLinkButton>
              <LrrButton
                variant="secondary"
                size="sm"
                loading={loading}
                leftIcon={<RefreshCw size={15} />}
                onClick={loadData}
                id="btn-refresh-dashboard"
              >
                Actualizar
              </LrrButton>
            </div>
          }
        />

        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
            <p>Cargando métricas...</p>
          </div>
        ) : !data ? (
          <LrrEmptyState
            title="No se pudieron cargar los datos"
            description="Verifica tu conexión con el servidor e intenta nuevamente."
            action={<LrrButton onClick={loadData}>Reintentar</LrrButton>}
          />
        ) : (
          <>
            {/* Centro de Acción — Rutina Diaria */}
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Centro de Acción — Rutina Diaria</h2>
              <div className={styles.actionGrid}>
                <LrrCard padding="20px">
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={17} color="var(--color-warning)" /> Pagos por Validar
                      </h2>
                      <p className={styles.cardSub}>
                        Confirma transferencias o cobros pendientes en un clic
                      </p>
                    </div>
                    <LrrBadge variant={pendingPayments.length > 0 ? 'warning' : 'success'}>
                      {summary?.counts.pedidosPorValidarPago ?? pendingPayments.length} pendientes
                    </LrrBadge>
                  </div>

                  {pendingPayments.length === 0 ? (
                    <div className={styles.actionDone}>
                      <CheckCircle2 size={28} color="var(--color-success)" />
                      <p>¡Todo al día! No tienes pagos pendientes por validar.</p>
                    </div>
                  ) : (
                    <div className={styles.pendingList}>
                      {pendingPayments.map((p) => {
                        const waText = `Hola ${p.nombre}, te escribimos de *${BRAND_NAME}* sobre tu pedido *#${String(p.id).padStart(5, '0')}* por *${fmtCOP(p.total)} COP*. ¿Nos compartes por favor el comprobante para confirmar tu pago?`
                        return (
                          <div key={p.id} className={styles.pendingRow}>
                            <div className={styles.pendingInfo}>
                              <div className={styles.pendingTop}>
                                <strong className="tabular-nums">
                                  #{String(p.id).padStart(5, '0')} · {p.nombre}
                                </strong>
                                <LrrBadge variant="neutral">
                                  {PAYMENT_METHOD_LABELS[p.pago] || p.pago}
                                </LrrBadge>
                              </div>
                              <p className={styles.pendingMeta}>
                                {p.barrio || 'Bogotá'} · {fmtDateCO(p.fecha, { withTime: true })} ·{' '}
                                <strong className="tabular-nums" style={{ color: 'var(--color-primary)' }}>
                                  {fmtCOP(p.total)}
                                </strong>
                              </p>
                            </div>

                            <div className={styles.pendingActions}>
                              <LrrButton
                                size="sm"
                                variant="accent"
                                loading={validatingId === p.id}
                                leftIcon={<CheckCircle2 size={14} />}
                                onClick={() => handleValidatePayment(p.id, p.nombre)}
                              >
                                Validar Pago
                              </LrrButton>
                              <LrrLinkButton
                                href={buildWhatsAppUrl(p.telefono, waText)}
                                external
                                variant="whatsapp"
                                size="sm"
                                title="Solicitar comprobante por WhatsApp"
                                leftIcon={<WhatsAppIcon size={14} />}
                              >
                                WhatsApp
                              </LrrLinkButton>
                              <LrrLinkButton
                                href={`/admin/pedidos?q=${encodeURIComponent(p.telefono)}`}
                                variant="secondary"
                                size="sm"
                                title="Ver pedido"
                                leftIcon={<ExternalLink size={13} />}
                              >
                                Ver
                              </LrrLinkButton>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </LrrCard>

                <LrrCard padding="20px">
                  <div className={styles.cardHeader}>
                    <div>
                      <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Sparkles size={17} color="var(--color-primary)" /> Accesos Rápidos
                      </h2>
                      <p className={styles.cardSub}>Operación inmediata del negocio</p>
                    </div>
                  </div>

                  <div className={styles.quickStack}>
                    <LrrLinkButton href="/admin/pedidos?pos=1" size="lg" fullWidth leftIcon={<Plus size={18} />}>
                      Nuevo Pedido (POS)
                    </LrrLinkButton>

                    <div className={styles.quickTiles}>
                      <Link href="/admin/pedidos" className={styles.quickTile}>
                        <div className={styles.quickTileIcon}>
                          <Truck size={18} />
                        </div>
                        <div className={styles.quickTileBody}>
                          <strong className="tabular-nums">
                            {summary?.counts.pedidosPorDespachar ?? 0}
                          </strong>
                          <span>Por despachar</span>
                        </div>
                        <ArrowRight size={15} className={styles.quickTileArrow} />
                      </Link>

                      <Link href="/admin/inventario?filter=low" className={styles.quickTile}>
                        <div className={`${styles.quickTileIcon} ${styles.quickTileWarn}`}>
                          <AlertTriangle size={18} />
                        </div>
                        <div className={styles.quickTileBody}>
                          <strong className="tabular-nums">
                            {summary?.counts.stockCritico ?? data.stockBajo.length}
                          </strong>
                          <span>Stock crítico</span>
                        </div>
                        <ArrowRight size={15} className={styles.quickTileArrow} />
                      </Link>

                      <Link href="/admin/cupones" className={styles.quickTile}>
                        <div className={styles.quickTileIcon}>
                          <Tag size={18} />
                        </div>
                        <div className={styles.quickTileBody}>
                          <strong className="tabular-nums">
                            {summary?.counts.cuponesActivos ?? 0}
                          </strong>
                          <span>Cupones activos</span>
                        </div>
                        <ArrowRight size={15} className={styles.quickTileArrow} />
                      </Link>
                    </div>
                  </div>
                </LrrCard>
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Resumen General</h2>
              <div className={styles.kpiGrid}>
                <KpiCard
                  icon={<DollarSign size={16} />}
                  label="Ventas Hoy"
                  value={fmtCOP(data.hoy.total)}
                  sub={`${data.hoy.pedidos} pedidos hoy`}
                  accent="teal"
                />
                <KpiCard
                  icon={<TrendingUp size={16} />}
                  label="Ventas del Mes"
                  value={fmtCOP(data.mes.total)}
                  sub={`${data.mes.pedidos} pedidos este mes`}
                  trend={data.crecimientoMes}
                  trendLabel="vs mes anterior"
                  accent="green"
                />
                <KpiCard
                  icon={<Receipt size={16} />}
                  label="Ticket Promedio"
                  value={fmtCOP(data.general.ticketPromedio)}
                  sub={`${data.general.totalPedidos} pedidos totales`}
                  accent="blue"
                />
                <KpiCard
                  icon={<Wallet size={16} />}
                  label="Ganancia Real (Mes)"
                  value={fmtCOP(data.mes.gananciaNetaMes)}
                  sub={`Bruto: ${fmtCOP(data.mes.total)}`}
                  accent="green"
                />
                <KpiCard
                  icon={<Clock size={16} />}
                  label="Cobros Pendientes"
                  value={fmtCOP(data.general.totalPendienteValor)}
                  sub={`${data.general.pendientes} pedidos por cobrar`}
                  accent="amber"
                />
                <KpiCard
                  icon={<XCircle size={16} />}
                  label="Tasa de Cancelación"
                  value={`${data.general.tasaCancelacion}%`}
                  sub={data.general.tasaCancelacion <= 5 ? 'Saludable (< 5%)' : 'Revisar causas'}
                  accent={data.general.tasaCancelacion > 5 ? 'red' : 'teal'}
                />
              </div>
            </section>

            <section className={styles.section}>
              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={17} color="var(--color-primary)" /> Ventas — Últimos 30 días
                    </h2>
                    <p className={styles.cardSub}>Ingresos diarios e histórico de pedidos</p>
                  </div>
                  <div className={styles.mesStats}>
                    <div className={styles.mesStat}>
                      <span className={`${styles.mesStatVal} tabular-nums`}>{fmtCOP(data.mesAnterior.total)}</span>
                      <span className={styles.mesStatLabel}>Mes anterior</span>
                    </div>
                    <div className={`${styles.mesStat} ${styles.mesStatHighlight}`}>
                      <span className={`${styles.mesStatVal} tabular-nums`}>{fmtCOP(data.mes.total)}</span>
                      <span className={styles.mesStatLabel}>Este mes</span>
                    </div>
                  </div>
                </div>
                <SalesChart data={data.ventasPorDia} />
              </LrrCard>
            </section>

            <section className={styles.twoColSection}>
              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Clock size={17} color="var(--color-primary)" /> Pedidos por Hora
                    </h2>
                    <p className={styles.cardSub}>Horarios de mayor actividad</p>
                  </div>
                </div>
                <HourlyChart data={data.ventasPorHora} />
                {(() => {
                  const pico = data.ventasPorHora.reduce(
                    (a, b) => (a.pedidos > b.pedidos ? a : b),
                    data.ventasPorHora[0]
                  )
                  if (!pico || pico.pedidos === 0) return null
                  const hr = pico.hora
                  const ampm = hr < 12 ? 'AM' : 'PM'
                  const h12 = hr === 0 ? 12 : hr > 12 ? hr - 12 : hr
                  return (
                    <p className={styles.picoCopy}>
                      Hora pico: <strong>{h12}:00 {ampm}</strong> con {pico.pedidos} pedidos
                    </p>
                  )
                })()}
              </LrrCard>

              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ShoppingBag size={17} color="var(--color-primary)" /> Ventas por Categoría
                    </h2>
                    <p className={styles.cardSub}>Distribución de ingresos por línea</p>
                  </div>
                </div>
                <CategoryChart data={data.ventasPorCategoria} />
              </LrrCard>
            </section>

            <section className={styles.section}>
              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Estado de Pedidos</h2>
                    <p className={styles.cardSub}>
                      {data.general.totalPedidos} pedidos activos · {data.general.pedidosConCupon} usaron cupón
                    </p>
                  </div>
                  <LrrBadge variant="warning" icon={<Tag size={12} />}>
                    Cupones:{' '}
                    {data.general.totalPedidos > 0
                      ? Math.round((data.general.pedidosConCupon / data.general.totalPedidos) * 100)
                      : 0}
                    %
                  </LrrBadge>
                </div>
                <div className={styles.estadoGrid}>
                  {Object.entries(data.estados).map(([estado, count]) => {
                    const pct = totalEstados > 0 ? Math.round((count / totalEstados) * 100) : 0
                    return (
                      <div key={estado} className={styles.estadoItem}>
                        <div className={styles.estadoHeader}>
                          <span className={styles.estadoName}>{estado}</span>
                          <span className={`${styles.estadoCount} tabular-nums`}>{count}</span>
                        </div>
                        <div className={styles.estadoTrack}>
                          <div
                            className={styles.estadoFill}
                            style={{
                              width: `${pct}%`,
                              backgroundColor: ESTADO_COLOR[estado] ?? '#0D9488',
                            }}
                          />
                        </div>
                        <span className={`${styles.estadoPct} tabular-nums`}>{pct}%</span>
                      </div>
                    )
                  })}
                </div>
              </LrrCard>
            </section>

            <section className={styles.section}>
              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Top Productos</h2>
                    <p className={styles.cardSub}>Los más vendidos del historial</p>
                  </div>
                  <LrrTabs<ProductTab>
                    activeId={productTab}
                    onChange={setProductTab}
                    tabs={[
                      { id: 'qty', label: 'Por unidades' },
                      { id: 'ingresos', label: 'Por ingresos' },
                    ]}
                  />
                </div>
                <TopProductsTable
                  data={productTab === 'qty' ? data.topProductos : data.topProductosPorIngresos}
                  byRevenue={productTab === 'ingresos'}
                />
              </LrrCard>
            </section>

            <section className={styles.twoColSection}>
              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={17} color="var(--color-primary)" /> Clientes
                    </h2>
                    <p className={styles.cardSub}>
                      {data.clientes.total} clientes · {data.clientes.vip} VIP · {data.clientes.recurrentes} recurrentes
                    </p>
                  </div>
                </div>
                <div className={styles.clienteSegmentos}>
                  <div className={styles.segmento} style={{ '--seg-color': '#F59E0B' } as React.CSSProperties}>
                    <Crown size={16} color="#F59E0B" />
                    <strong className="tabular-nums">{data.clientes.vip}</strong>
                    <span>VIP</span>
                  </div>
                  <div className={styles.segmento} style={{ '--seg-color': '#0D9488' } as React.CSSProperties}>
                    <Repeat size={16} color="#0D9488" />
                    <strong className="tabular-nums">{data.clientes.recurrentes}</strong>
                    <span>Recurrentes</span>
                  </div>
                  <div className={styles.segmento} style={{ '--seg-color': '#3B82F6' } as React.CSSProperties}>
                    <Sparkles size={16} color="#3B82F6" />
                    <strong className="tabular-nums">{data.clientes.nuevos}</strong>
                    <span>Nuevos</span>
                  </div>
                </div>
                <TopClientesTable
                  data={data.clientes.top}
                  tasaRecurrencia={data.clientes.tasaRecurrencia}
                  lvtPromedio={data.clientes.lvtPromedio}
                />
              </LrrCard>

              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <AlertTriangle size={17} color="var(--color-warning)" /> Stock Bajo
                    </h2>
                    <p className={styles.cardSub}>Productos con 5 o menos unidades</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <LrrBadge variant={data.stockBajo.length > 0 ? 'danger' : 'success'}>
                      {data.stockBajo.length}
                    </LrrBadge>
                    <Link href="/admin/inventario?filter=low" className={styles.inlineLink}>
                      Reponer en Inventario <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
                {data.stockBajo.length === 0 ? (
                  <div className={styles.stockOk}>
                    <CheckCircle2 size={30} color="var(--color-success)" />
                    <p>Todo el inventario está bien surtido</p>
                  </div>
                ) : (
                  <div className={styles.stockList}>
                    {data.stockBajo.map((p) => (
                      <div key={p.id} className={styles.stockRow}>
                        <div>
                          <p className={styles.stockName}>{p.nombre}</p>
                          <p className={styles.stockCat}>{p.categoria}</p>
                        </div>
                        <LrrBadge
                          variant={p.stock === 0 ? 'danger' : p.stock <= 2 ? 'warning' : 'primary'}
                        >
                          {p.stock === 0 ? 'Agotado' : `${p.stock} uds`}
                        </LrrBadge>
                      </div>
                    ))}
                  </div>
                )}
              </LrrCard>
            </section>

            <section className={styles.twoColSection}>
              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Star size={17} color="var(--color-amber)" /> Calificaciones
                    </h2>
                    <p className={styles.cardSub}>Distribución de reseñas de clientes</p>
                  </div>
                </div>
                <RatingChart
                  data={data.rating.distribucion}
                  avg={data.rating.avg}
                  total={data.rating.total}
                />
              </LrrCard>

              <LrrCard padding="20px">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MessageSquare size={17} color="var(--color-primary)" /> Últimas Reseñas
                    </h2>
                    <p className={styles.cardSub}>Comentarios recientes de clientes</p>
                  </div>
                </div>
                {data.rating.recientes.length === 0 ? (
                  <p className="chart-empty">Sin reseñas aún</p>
                ) : (
                  <div className={styles.resenasList}>
                    {data.rating.recientes.map((r, i) => (
                      <div key={i} className={styles.resenaRow}>
                        <div className={styles.resenaStars}>
                          {'★'.repeat(r.estrellas)}
                          {'☆'.repeat(5 - r.estrellas)}
                        </div>
                        <p className={styles.resenaText}>{r.comentario || 'Sin comentario'}</p>
                        <p className={styles.resenaFecha}>
                          {new Date(r.fecha).toLocaleDateString('es-CO', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </LrrCard>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
