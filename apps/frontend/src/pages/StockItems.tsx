import { ArrowDownUp, CircleCheck, CircleDollarSign, CircleX, Cpu, Package, Plus, TriangleAlert } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { EditRecordDialog } from "../components/EditRecordDialog"
import { MetricCard } from "../components/home/MetricCard"
import { StockItemDetailsDialog } from "../components/stock/StockItemDetailsDialog"
import { StockItemForm } from "../components/stock/StockItemForm"
import { StockItemsTable } from "../components/stock/StockItemsTable"
import { StockToolbar, type ToolbarFilterGroup, type ToolbarOption } from "../components/stock/StockToolbar"
import { movementsHref } from "../components/stock/stock-links"
import { useDebouncedValue } from "../hooks/useDebouncedValue"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemotePage } from "../hooks/useRemotePage"
import { useToast } from "../hooks/useToast"
import { toApiError } from "../services/http/errors/to-api-error"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { getStockSummary, listStockItems, updateStockItem } from "../services/stock-items-api"
import type { MetricItem } from "../types/metric"
import type { StockItem, StockItemKind, StockItemSort, StockLevel, StockSummary } from "../types/stock"
import { formatCurrency } from "../utils/format-currency"
import { capitalize, stockItemLabels } from "../utils/stock"

const DEFAULT_PAGE_SIZE = 8
const SEARCH_DEBOUNCE_MS = 350

type StatusFilter = "active" | "inactive" | "all"

const statusOptions = [
  { value: "active", label: "Ativos" },
  { value: "inactive", label: "Inativos" },
  { value: "all", label: "Todos" },
] satisfies ToolbarOption<StatusFilter>[]

const levelOptions = [
  { value: "normal", label: "Normal" },
  { value: "low", label: "Estoque baixo" },
  { value: "out", label: "Sem estoque" },
] satisfies ToolbarOption<StockLevel>[]

const sortOptions = [
  { value: "name-asc", label: "Nome (A–Z)" },
  { value: "name-desc", label: "Nome (Z–A)" },
  { value: "code-asc", label: "Código (crescente)" },
  { value: "code-desc", label: "Código (decrescente)" },
  { value: "stock-asc", label: "Menor estoque" },
  { value: "stock-desc", label: "Maior estoque" },
] satisfies ToolbarOption<StockItemSort>[]

const AVAILABLE_LEVELS: readonly StockLevel[] = ["normal", "low"]

function isStatusFilter(value: string): value is StatusFilter {
  return statusOptions.some((option) => option.value === value)
}

function isStockLevel(value: string): value is StockLevel {
  return levelOptions.some((option) => option.value === value)
}

function sameLevels(a: readonly StockLevel[], b: readonly StockLevel[]) {
  return a.length === b.length && a.every((level) => b.includes(level))
}

const headerLinkClasses = "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-base font-semibold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"

interface SummaryState {
  summary: StockSummary | null
  failed: boolean
}

function useStockSummary(kind: StockItemKind, version: number) {
  const [state, setState] = useState<SummaryState>({ summary: null, failed: false })

  useEffect(() => {
    const controller = new AbortController()
    getStockSummary(kind, controller.signal).then(
      (summary) => setState({ summary, failed: false }),
      (error: unknown) => {
        if (!(toApiError(error) instanceof RequestCanceledError)) setState((current) => ({ ...current, failed: true }))
      },
    )
    return () => controller.abort()
  }, [kind, version])

  return state
}

function metricsFor(kind: StockItemKind, summary: StockSummary | null): (MetricItem & { levels?: readonly StockLevel[] })[] {
  const display = (value: number | undefined) => (value === undefined ? "–" : value.toLocaleString("pt-BR"))
  const money = (value: number | undefined) => (value === undefined ? "–" : formatCurrency(value))
  const plural = stockItemLabels[kind].plural

  if (kind === "product") {
    return [
      { label: "Total de produtos", value: display(summary?.total), icon: Package, iconTone: "sky" },
      { label: "Produtos disponíveis", value: display(summary?.available), icon: CircleCheck, iconTone: "green", levels: AVAILABLE_LEVELS },
      { label: "Sem estoque", value: display(summary?.outOfStock), icon: CircleX, iconTone: "danger", levels: ["out"] },
      { label: "Estoque baixo", value: display(summary?.lowStock), icon: TriangleAlert, iconTone: "amber", levels: ["low"] },
      {
        label: "Potencial de venda",
        value: money(summary?.saleValue),
        valueDescription: summary && summary.itemsWithoutPrice > 0 ? `${summary.itemsWithoutPrice} produto(s) com saldo sem preço de venda não entram no cálculo` : undefined,
        icon: CircleDollarSign,
        iconTone: "oil",
      },
    ]
  }

  return [
    { label: `Total de ${plural}`, value: display(summary?.total), icon: Cpu, iconTone: "sky" },
    { label: `${capitalize(plural)} disponíveis`, value: display(summary?.available), icon: CircleCheck, iconTone: "green", levels: AVAILABLE_LEVELS },
    { label: "Sem estoque", value: display(summary?.outOfStock), icon: CircleX, iconTone: "danger", levels: ["out"] },
    { label: "Estoque baixo", value: display(summary?.lowStock), icon: TriangleAlert, iconTone: "amber", levels: ["low"] },
    {
      label: "Total de custos",
      value: money(summary?.totalCost),
      valueDescription: summary && summary.itemsWithoutCost > 0 ? `${summary.itemsWithoutCost} peça(s) com saldo sem custo informado não entram no cálculo` : undefined,
      icon: CircleDollarSign,
      iconTone: "blue",
    },
  ]
}

export function StockItems({ kind }: { kind: StockItemKind }) {
  const labels = stockItemLabels[kind]
  const { toast } = useToast()
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const [query, setQuery] = useState("")
  const search = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS)
  const [status, setStatus] = useState<StatusFilter>("active")
  const [levels, setLevels] = useState<StockLevel[]>([])
  const [sort, setSort] = useState<StockItemSort>("name-asc")
  const [page, setPage] = useState(1)
  const [summaryVersion, setSummaryVersion] = useState(0)
  const summaryState = useStockSummary(kind, summaryVersion)
  const [viewing, setViewing] = useState<StockItem | null>(null)
  const [editing, setEditing] = useState<StockItem | null>(null)
  const [statusTarget, setStatusTarget] = useState<StockItem | null>(null)
  const [changingStatus, setChangingStatus] = useState(false)

  const [previousSearch, setPreviousSearch] = useState(search)
  if (search !== previousSearch) {
    setPreviousSearch(search)
    setPage(1)
  }

  const load = useCallback(
    (signal: AbortSignal) => listStockItems(kind, {
      page,
      limit: pageSize,
      search,
      active: status === "all" ? undefined : status === "active",
      levels,
      sort,
    }, signal),
    [kind, page, pageSize, search, status, levels, sort],
  )
  const { state, reload, updateItems } = useRemotePage(load)
  const items = useMemo<StockItem[]>(() => (state.status === "success" ? state.page.items : []), [state])
  const total = state.status === "success" ? state.page.total : 0
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  // a última página pode deixar de existir depois de filtrar, desativar ou mudar o tamanho da página
  if (state.status === "success" && !state.refreshing && page > pageCount) setPage(pageCount)

  const pageOf = useCallback((id: string) => (items.some((item) => item.id === id) ? page : null), [items, page])
  const { highlightedId, highlight } = useRecordHighlight(state.status === "success", pageOf, setPage)

  const filtered = search !== "" || status !== "active" || levels.length > 0
  const activeFilterCount = (status !== "active" ? 1 : 0) + levels.length

  const changeStatus = (value: string) => {
    if (!isStatusFilter(value)) return
    setStatus(value)
    setPage(1)
  }
  const changeLevels = (values: string[]) => {
    setLevels(values.filter(isStockLevel))
    setPage(1)
  }
  const clearFilters = () => {
    setStatus("active")
    setLevels([])
    setPage(1)
  }
  const clearAll = () => {
    clearFilters()
    setQuery("")
  }
  const selectMetric = (metricLevels: readonly StockLevel[]) => {
    const selected = status === "active" && sameLevels(levels, metricLevels)
    setStatus("active")
    setLevels(selected ? [] : [...metricLevels])
    setPage(1)
  }

  const filterGroups: ToolbarFilterGroup[] = [
    { kind: "single", id: "status", label: "Situação do cadastro", options: statusOptions, value: status, onChange: changeStatus },
    { kind: "multiple", id: "levels", label: "Situação do estoque", options: levelOptions, value: levels, onChange: changeLevels },
  ]

  const refreshAfterChange = () => {
    reload()
    setSummaryVersion((current) => current + 1)
  }

  const saveEdit = (updated: StockItem) => {
    updateItems((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    setEditing(null)
    highlight(updated.id)
    refreshAfterChange()
  }

  const startEdit = (item: StockItem) => {
    setViewing(null)
    setEditing(item)
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || changingStatus) return
    const activate = !statusTarget.active
    setChangingStatus(true)
    try {
      const updated = await updateStockItem(kind, statusTarget.id, { ativo: activate })
      toast({
        variant: "success",
        title: `${capitalize(labels.singular)} ${activate ? "reativad" : "desativad"}${labels.article}!`,
        description: <><strong className="font-semibold">{updated.name}</strong> {activate ? `voltou a ficar disponível para ${kind === "part" ? "OS" : "vendas"} e movimentações.` : "não poderá ser usad" + labels.article + ` em novas ${kind === "part" ? "OS" : "vendas"}. O saldo e o histórico foram mantidos.`}</>,
      })
      refreshAfterChange()
    } catch (error) {
      toast({
        variant: "error",
        title: activate ? "Falha ao reativar" : "Falha ao desativar",
        description: <>Não foi possível alterar <strong className="font-medium">{statusTarget.name}</strong>.<br />{toApiError(error).message}</>,
      })
    } finally {
      setChangingStatus(false)
      setStatusTarget(null)
    }
  }

  const metrics = metricsFor(kind, summaryState.summary)
  const title = `Estoque de ${labels.plural}`

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">{title}</h1>
        <div className="flex flex-wrap gap-3 max-[479px]:w-full max-[479px]:[&>*]:flex-1">
          <Link className={`${headerLinkClasses} border-[0.8px] border-stratus-blue-primary bg-white text-regal-blue-primary hover:bg-light-gray-primary`} to={movementsHref({ kind })}>
            <ArrowDownUp aria-hidden="true" size={16} />
            Ver movimentações
          </Link>
          <Link className={`${headerLinkClasses} bg-regal-blue-primary text-white shadow-[0_2px_5px_rgb(0_0_0_/_10%)] hover:bg-stratus-blue-primary`} to={`${labels.path}/nov${labels.article}`}>
            <Plus aria-hidden="true" size={16} />
            Nov{labels.article} {labels.singular}
          </Link>
        </div>
      </header>

      <section aria-labelledby="stock-metrics-heading" className="@container min-[1280px]:flex-none">
        <h2 className="sr-only" id="stock-metrics-heading">Indicadores do estoque de {labels.plural}</h2>
        {summaryState.failed && !summaryState.summary && (
          <p className="m-0 mb-3 text-[13px] text-danger-primary" role="alert">Não foi possível carregar os indicadores. Eles serão atualizados na próxima alteração.</p>
        )}
        {/* Flex com crescimento: os 5 indicadores ocupam toda a linha em qualquer quebra, sem deixar células vazias. */}
        <div className="flex min-w-0 flex-wrap gap-3 @min-[1100px]:gap-4 @min-[1400px]:gap-6 [&>.metric-card]:flex-[1_1_100%] @min-[340px]:[&>.metric-card]:flex-[1_1_140px] @min-[540px]:[&>.metric-card]:flex-[1_1_160px]">
          {metrics.map(({ levels: metricLevels, ...metric }) => (
            <MetricCard
              key={metric.label}
              metric={metric}
              onSelect={metricLevels ? () => selectMetric(metricLevels) : undefined}
              selected={metricLevels !== undefined && status === "active" && sameLevels(levels, metricLevels)}
            />
          ))}
        </div>
      </section>

      <StockToolbar
        activeFilterCount={activeFilterCount}
        filterGroups={filterGroups}
        onClearFilters={clearFilters}
        onQueryChange={setQuery}
        onSortChange={(value) => {
          setSort(value)
          setPage(1)
        }}
        query={query}
        searchId={`${kind}-search`}
        searchLabel={kind === "part" ? "Buscar peças por nome, código, marca ou modelo" : "Buscar produtos por nome, código ou categoria"}
        searchPlaceholder={kind === "part" ? "Buscar por nome, código, marca ou modelo" : "Buscar por nome, código ou categoria"}
        searching={state.status === "success" && (state.refreshing || search !== query.trim())}
        sort={sort}
        sortOptions={sortOptions}
      />

      <section aria-labelledby="stock-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="stock-list-heading">Lista de {labels.plural}</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && !state.refreshing && <>{total === 1 ? `1 ${labels.singular} encontrad${labels.article}` : `${total} ${labels.plural} encontrad${labels.article}s`}, página {Math.min(page, pageCount)} de {pageCount}.</>}
        </p>
        <StockItemsTable
          error={state.status === "error" ? state.error : null}
          filtered={filtered}
          highlightedId={highlightedId}
          items={items}
          kind={kind}
          loading={state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={clearAll}
          onEdit={startEdit}
          onPageChange={setPage}
          onRetry={reload}
          onToggleActive={setStatusTarget}
          onView={setViewing}
          page={Math.min(page, pageCount)}
          pageCount={pageCount}
          pageSize={pageSize}
          refreshing={state.status === "success" && state.refreshing}
        />
      </section>

      <StockItemDetailsDialog item={viewing} onClose={() => setViewing(null)} onEdit={startEdit} />

      <EditRecordDialog onClose={() => setEditing(null)} open={editing !== null} title={`Editar ${labels.singular}`} titleId={`edit-${kind}-title`}>
        {editing && <StockItemForm editing={{ item: editing, onSave: saveEdit, onCancel: () => setEditing(null) }} key={editing.id} kind={kind} />}
      </EditRecordDialog>

      <ConfirmDialog
        confirmLabel={statusTarget?.active === false ? "Reativar" : "Desativar"}
        description={statusTarget && (statusTarget.active ? (
          <><strong className="font-semibold">{statusTarget.name}</strong> deixará de aparecer para novas {kind === "part" ? "ordens de serviço" : "vendas"}. O saldo em estoque e o histórico de movimentações serão mantidos, e {labels.article} {labels.singular} poderá ser reativad{labels.article} depois.</>
        ) : (
          <><strong className="font-semibold">{statusTarget.name}</strong> voltará a ficar disponível para novas {kind === "part" ? "ordens de serviço" : "vendas"} e movimentações.</>
        ))}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void confirmStatusChange()}
        open={statusTarget !== null}
        pending={changingStatus}
        pendingLabel={statusTarget?.active === false ? "Reativando…" : "Desativando…"}
        title={statusTarget ? `${statusTarget.active ? "Desativar" : "Reativar"} ${labels.singular}?` : ""}
        tone={statusTarget?.active === false ? "default" : "danger"}
      />
    </div>
  )
}
