import { CircleCheck, CircleDollarSign, CircleX, Clock, Plus } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { MetricCard } from "../components/home/MetricCard"
import { saleStatusLabels, saleTypeLabels } from "../components/sales/sale-format"
import { SalesTable } from "../components/sales/SalesTable"
import { StockToolbar, type ToolbarFilterGroup, type ToolbarOption } from "../components/stock/StockToolbar"
import { useSalesList, useSalesSummary, type SalePeriodFilter, type SaleStatusFilter, type SaleTypeFilter } from "../hooks/useSalesList"
import type { MetricItem } from "../types/metric"
import type { SaleSort, SaleStatus } from "../types/sale"
import { formatCurrency } from "../utils/format-currency"

const DEFAULT_PAGE_SIZE = 8

const statusOptions = [
  { value: "all", label: "Todos" },
  ...(["aberta", "finalizada", "cancelada"] as const).map((value) => ({ value, label: saleStatusLabels[value] })),
] satisfies ToolbarOption<SaleStatusFilter>[]

const typeOptions = [
  { value: "all", label: "Todos" },
  { value: "A", label: saleTypeLabels.A },
  { value: "O", label: saleTypeLabels.O },
] satisfies ToolbarOption<SaleTypeFilter>[]

const periodOptions = [
  { value: "all", label: "Todo o período" },
  { value: "7", label: "Últimos 7 dias" },
  { value: "30", label: "Últimos 30 dias" },
  { value: "90", label: "Últimos 90 dias" },
] satisfies ToolbarOption<SalePeriodFilter>[]

const sortOptions = [
  { value: "date-desc", label: "Mais recentes" },
  { value: "date-asc", label: "Mais antigas" },
  { value: "number-desc", label: "Código (decrescente)" },
  { value: "number-asc", label: "Código (crescente)" },
  { value: "total-desc", label: "Maior valor" },
  { value: "total-asc", label: "Menor valor" },
  { value: "client-asc", label: "Cliente (A–Z)" },
  { value: "client-desc", label: "Cliente (Z–A)" },
] satisfies ToolbarOption<SaleSort>[]

const isStatusFilter = (value: string): value is SaleStatusFilter => statusOptions.some((option) => option.value === value)
const isTypeFilter = (value: string): value is SaleTypeFilter => typeOptions.some((option) => option.value === value)
const isPeriodFilter = (value: string): value is SalePeriodFilter => periodOptions.some((option) => option.value === value)

type SaleMetric = MetricItem & { status: SaleStatus | null }

export function Sales() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const list = useSalesList(pageSize)
  const summaryState = useSalesSummary(list.summaryFilters)
  const summary = summaryState.status === "success" ? summaryState.summary : null
  const count = (value: number | undefined) => (value === undefined ? "—" : value.toLocaleString("pt-BR"))
  const unavailable = summaryState.status === "error" ? "Indicador indisponível no momento" : undefined

  const metrics: SaleMetric[] = [
    { label: "Vendas realizadas", value: count(summary?.finalized), valueDescription: unavailable ?? "vendas finalizadas", icon: CircleCheck, iconTone: "green", status: "finalizada" },
    { label: "Faturamento", value: summary ? formatCurrency(summary.revenue) : "—", valueDescription: unavailable ?? "soma das vendas finalizadas", icon: CircleDollarSign, iconTone: "blue", status: null },
    { label: "Aguardando pagamento", value: count(summary?.open), valueDescription: unavailable ?? "vendas em aberto", icon: Clock, iconTone: "amber", status: "aberta" },
    { label: "Vendas canceladas", value: count(summary?.canceled), valueDescription: unavailable, icon: CircleX, iconTone: "danger", status: "cancelada" },
  ]

  const filterGroups: ToolbarFilterGroup[] = [
    { kind: "single", id: "status", label: "Status", options: statusOptions, value: list.status, onChange: (value) => isStatusFilter(value) && list.setStatus(value) },
    { kind: "single", id: "type", label: "Tipo de venda", options: typeOptions, value: list.type, onChange: (value) => isTypeFilter(value) && list.setType(value) },
    { kind: "single", id: "period", label: "Período", options: periodOptions, value: list.period, onChange: (value) => isPeriodFilter(value) && list.setPeriod(value) },
  ]

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Vendas</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/vendas/nova"
        >
          <Plus aria-hidden="true" size={16} />
          Nova venda
        </Link>
      </header>

      <section aria-busy={summaryState.status === "loading"} aria-labelledby="sales-metrics-heading" className="@container min-[1280px]:flex-none">
        <h2 className="sr-only" id="sales-metrics-heading">Indicadores de vendas</h2>
        <div className="grid min-w-0 grid-cols-1 gap-3 @min-[340px]:grid-cols-2 @min-[900px]:grid-cols-4 @min-[900px]:gap-4 @min-[1400px]:gap-6">
          {metrics.map(({ status, ...metric }) => (
            <MetricCard
              key={metric.label}
              metric={metric}
              onSelect={status ? () => list.setStatus(list.status === status ? "all" : status) : undefined}
              selected={status !== null && list.status === status}
            />
          ))}
        </div>
      </section>

      <StockToolbar
        activeFilterCount={list.activeFilterCount}
        filterGroups={filterGroups}
        onClearFilters={list.clearFilters}
        onQueryChange={list.setQuery}
        query={list.query}
        searchId="sales-search"
        searchLabel="Buscar vendas por número ou cliente"
        searchPlaceholder="Buscar por número da venda ou cliente"
        searching={list.searching}
        sort={list.sort}
        sortOptions={sortOptions}
        onSortChange={list.setSort}
      />

      <section aria-labelledby="sales-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="sales-list-heading">Lista de vendas</h2>
        <p aria-live="polite" className="sr-only">
          {list.state.status === "success" && !list.state.refreshing && <>{list.total === 1 ? "1 venda encontrada" : `${list.total} vendas encontradas`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <SalesTable
          error={list.state.status === "error" ? list.state.error : null}
          filtered={list.filtered}
          loading={list.state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={list.clearAll}
          onPageChange={list.setPage}
          onRetry={list.reload}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={pageSize}
          refreshing={list.state.status === "success" && list.state.refreshing}
          sales={list.items}
        />
      </section>
    </div>
  )
}
