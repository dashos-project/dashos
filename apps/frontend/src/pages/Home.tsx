import { ClipboardCheck, ClipboardPenLine, TriangleAlert, Wrench } from "lucide-react"
import { useMemo } from "react"
import { overdueOrders, upcomingDeliveries } from "../components/home/dashboard-orders"
import { DeliveryTable } from "../components/home/DeliveryTable"
import { MetricCard } from "../components/home/MetricCard"
import { OverdueOrdersPanel } from "../components/home/OverdueOrdersPanel"
import { RevenueCard } from "../components/home/RevenueCard"
import { countServiceOrders } from "../components/service-orders/service-order-stages"
import { useDailyRevenue } from "../hooks/useDailyRevenue"
import { useLoginSuccessToast } from "../hooks/useLoginSuccessToast"
import { useRemoteList } from "../hooks/useRemoteList"
import { listServiceOrders } from "../services/service-orders-api"
import type { MetricItem } from "../types/metric"
import { formatCurrency } from "../utils/format-currency"

const sectionHeadingClasses = "m-0 text-xl leading-[26px] font-medium text-soft-black min-[768px]:max-[1279px]:text-[18px] min-[768px]:max-[1279px]:leading-[22px] min-[1280px]:text-[18px] min-[1280px]:leading-6 max-[767px]:text-[18px]"
// Limita a área de "Próximas entregas" e "OS atrasadas" em telas altas: a tabela ajusta as linhas por página a essa
// altura e o painel de atrasadas mantém a rolagem própria. Não afeta notebooks e desktops convencionais.
// Não vale no modo quase quadrado de 1024–1599px, em que os painéis ficam empilhados.
const panelsMaxHeightClasses = "min-[1600px]:max-h-[46rem] [@media(min-width:1280px)_and_(min-aspect-ratio:3001/2000)]:max-h-[46rem]"
const sectionClasses = "flex min-w-0 flex-col gap-4 min-[768px]:max-[1279px]:gap-3 min-[1280px]:gap-2"

const UNAVAILABLE = "—"

export function Home() {
  useLoginSuccessToast()
  const { state, retry } = useRemoteList(listServiceOrders)
  const revenueState = useDailyRevenue()
  const orders = state.status === "success" ? state.items : null
  const ordersError = state.status === "error" ? state.error : null
  const ordersLoading = state.status === "loading"

  // um único instante de referência para KPIs, entregas e atrasos, recalculado a cada carga da lista
  const { metrics, deliveries, overdue } = useMemo(() => {
    const now = new Date()
    const unavailable = orders ? undefined : "Indicador indisponível no momento"
    const metricList: MetricItem[] = [
      { label: "Em atraso", value: countServiceOrders(orders, "overdue", now), valueDescription: unavailable, icon: TriangleAlert, iconTone: "danger" },
      { label: "Em execução", value: countServiceOrders(orders, "execution", now), valueDescription: unavailable, icon: Wrench, iconTone: "oil" },
      { label: "Abertas", value: countServiceOrders(orders, "open", now), valueDescription: unavailable, icon: ClipboardPenLine, iconTone: "blue" },
      { label: "Concluídas", value: countServiceOrders(orders, "finished", now), valueDescription: unavailable, icon: ClipboardCheck, iconTone: "green" },
    ]
    return {
      metrics: metricList,
      deliveries: orders ? upcomingDeliveries(orders, now) : [],
      overdue: orders ? overdueOrders(orders, now) : [],
    }
  }, [orders])

  const revenue = revenueState.status === "success" ? revenueState.revenue : null
  const revenueDescription = revenueState.status === "error" ? "Indicador indisponível no momento" : undefined
  const revenueMetrics = [
    { label: "Ordem de serviço", value: revenue ? formatCurrency(revenue.serviceOrders) : UNAVAILABLE, total: false },
    { label: "Venda de produtos", value: revenue ? formatCurrency(revenue.products) : UNAVAILABLE, total: false },
    { label: "Total arrecadado", value: revenue ? formatCurrency(revenue.total) : UNAVAILABLE, total: true },
  ]

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-4 [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:h-auto [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:min-h-full">
      <header className="min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Operação</h1>
      </header>

      <section aria-busy={ordersLoading} aria-labelledby="service-orders-heading" className={`@container ${sectionClasses} min-[1280px]:flex-none`}>
        <h2 className={sectionHeadingClasses} id="service-orders-heading">Ordem de serviço</h2>
        <div className="grid min-w-0 grid-cols-1 gap-3 @min-[340px]:grid-cols-2 @min-[700px]:grid-cols-4 min-[1280px]:gap-4">
          {metrics.map((metric) => <MetricCard compact key={metric.label} metric={metric} />)}
        </div>
      </section>

      <section aria-busy={revenueState.status === "loading"} aria-labelledby="revenue-heading" className={`${sectionClasses} min-[1280px]:flex-none`}>
        <h2 className={sectionHeadingClasses} id="revenue-heading">Faturamento diário</h2>
        <div className="grid min-w-0 grid-cols-[repeat(3,minmax(0,1fr))] gap-4 min-[768px]:max-[1279px]:gap-3 max-[767px]:grid-cols-1 max-[767px]:gap-3">
          {revenueMetrics.map((metric) => (
            <RevenueCard key={metric.label} label={metric.label} total={metric.total} value={metric.value} valueDescription={revenueDescription} />
          ))}
        </div>
      </section>

      <div className={`grid min-w-0 grid-cols-1 gap-6 min-[1280px]:min-h-0 min-[1280px]:flex-1 ${panelsMaxHeightClasses} min-[1280px]:grid-cols-[minmax(0,1.565fr)_minmax(0,1fr)] [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:flex-none [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:grid-cols-1 [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:grid-rows-[auto_auto]`}>
        <section aria-labelledby="upcoming-heading" className="flex min-h-0 min-w-0 flex-col gap-4 min-[768px]:max-[1279px]:gap-3 min-[1280px]:gap-[10px]">
          <h2 className={sectionHeadingClasses} id="upcoming-heading">Próximas entregas</h2>
          <DeliveryTable deliveries={deliveries} error={ordersError} loading={ordersLoading} onRetry={retry} />
        </section>

        <section aria-labelledby="overdue-heading" className="flex min-h-0 min-w-0 flex-col">
          <OverdueOrdersPanel error={ordersError} loading={ordersLoading} onRetry={retry} orders={overdue} />
        </section>
      </div>
    </div>
  )
}
