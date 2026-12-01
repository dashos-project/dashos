import { Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { Link } from "react-router"
import { MetricCard } from "../components/home/MetricCard"
import { serviceOrderMetrics } from "../components/service-orders/service-order-stages"
import { ServiceOrdersTable } from "../components/service-orders/ServiceOrdersTable"
import { ServiceOrdersToolbar } from "../components/service-orders/ServiceOrdersToolbar"
import { useRemoteList } from "../hooks/useRemoteList"
import { useServiceOrderList } from "../hooks/useServiceOrderList"
import { listServiceOrders } from "../services/service-orders-api"
import type { ServiceOrder } from "../types/service-order"

const DEFAULT_PAGE_SIZE = 7
const noServiceOrders: ServiceOrder[] = []

export function ServiceOrders() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const { state, retry } = useRemoteList(listServiceOrders)
  const serviceOrders = state.status === "success" ? state.items : noServiceOrders
  const metrics = useMemo(() => serviceOrderMetrics(state.status === "success" ? state.items : null), [state])
  const list = useServiceOrderList(serviceOrders, pageSize)
  const selectedMetric = metrics.find((metric) => metric.category === list.category)

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Ordens de serviço</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/ordens-de-servico/nova"
        >
          <Plus aria-hidden="true" size={16} />
          Nova OS
        </Link>
      </header>

      <section aria-labelledby="service-order-metrics-heading" className="@container min-[1280px]:flex-none">
        <h2 className="sr-only" id="service-order-metrics-heading">Indicadores das ordens de serviço</h2>
        {/* Flex com crescimento: os 5 indicadores ocupam toda a linha em qualquer quebra, sem deixar células vazias. */}
        <div className="flex min-w-0 flex-wrap gap-3 @min-[1000px]:gap-4 @min-[1400px]:gap-6 [&>.metric-card]:flex-[1_1_100%] @min-[340px]:[&>.metric-card]:flex-[1_1_140px] @min-[540px]:[&>.metric-card]:flex-[1_1_160px]">
          {metrics.map(({ category, ...metric }) => (
            <MetricCard
              key={metric.label}
              metric={metric}
              onSelect={() => list.toggleCategory(category)}
              selected={category === list.category}
            />
          ))}
        </div>
      </section>

      <ServiceOrdersToolbar
        activeFilterCount={list.activeFilterCount}
        filters={list.filters}
        onClearFilters={list.clearFilters}
        onFiltersChange={list.setFilters}
        onQueryChange={list.setQuery}
        onSortChange={list.setSort}
        query={list.query}
        sort={list.sort}
      />

      <section aria-labelledby="service-order-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="service-order-list-heading">Lista de ordens de serviço</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && <>{selectedMetric ? `Indicador ${selectedMetric.label} selecionado. ` : "Todas as categorias. "}{list.resultCount === 1 ? "1 ordem de serviço encontrada" : `${list.resultCount} ordens de serviço encontradas`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <ServiceOrdersTable
          error={state.status === "error" ? state.error : null}
          hasRecords={serviceOrders.length > 0}
          loading={state.status === "loading"}
          onClearSearch={list.clearAll}
          onRetry={retry}
          onPageChange={list.setPage}
          orders={list.pageItems}
          page={list.page}
          pageCount={list.pageCount}
          onCapacityChange={setTableCapacity}
          pageSize={pageSize}
        />
      </section>
    </div>
  )
}
