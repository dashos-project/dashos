import { Plus, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { StockMovementDetailsDialog } from "../components/stock/StockMovementDetailsDialog"
import { StockMovementsTable } from "../components/stock/StockMovementsTable"
import { StockToolbar, type ToolbarFilterGroup, type ToolbarOption } from "../components/stock/StockToolbar"
import { movementFiltersFrom, newMovementHref } from "../components/stock/stock-links"
import { useDebouncedValue } from "../hooks/useDebouncedValue"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemotePage } from "../hooks/useRemotePage"
import { getStockItem } from "../services/stock-items-api"
import { listMovementTypes, listStockMovements } from "../services/stock-movements-api"
import type { MovementKind, MovementSort, MovementType, StockItemKind, StockMovement } from "../types/stock"
import { movementKindLabels, movementKindOf } from "../utils/stock"

const DEFAULT_PAGE_SIZE = 8
const SEARCH_DEBOUNCE_MS = 350

type ItemKindFilter = "all" | StockItemKind
type PeriodFilter = "all" | "7" | "30" | "90"

const itemKindOptions = [
  { value: "all", label: "Todos" },
  { value: "part", label: "Peças" },
  { value: "product", label: "Produtos" },
] satisfies ToolbarOption<ItemKindFilter>[]

const movementKindOptions = (["entry", "exit", "adjustment"] as const).map((value) => ({ value, label: movementKindLabels[value] }))

const periodOptions = [
  { value: "all", label: "Todo o período" },
  { value: "7", label: "Últimos 7 dias" },
  { value: "30", label: "Últimos 30 dias" },
  { value: "90", label: "Últimos 90 dias" },
] satisfies ToolbarOption<PeriodFilter>[]

const sortOptions = [
  { value: "date-desc", label: "Mais recentes" },
  { value: "date-asc", label: "Mais antigas" },
] satisfies ToolbarOption<MovementSort>[]

const isItemKindFilter = (value: string): value is ItemKindFilter => itemKindOptions.some((option) => option.value === value)
const isPeriodFilter = (value: string): value is PeriodFilter => periodOptions.some((option) => option.value === value)
const isMovementKind = (value: string): value is MovementKind => movementKindOptions.some((option) => option.value === value)

// início do dia (fuso do navegador) de N-1 dias atrás: "últimos 7 dias" inclui hoje
function periodStart(period: PeriodFilter) {
  if (period === "all") return undefined
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - (Number(period) - 1))
  return date.toISOString()
}

// Tipo de movimentação (Entrada/Saída/Ajuste) e origem são filtros sobre tb_tipo_movimentacao. Combinados, valem os
// tipos que atendem aos dois; `null` indica que a combinação não tem nenhum tipo possível.
function typeIdsFor(types: readonly MovementType[], kinds: readonly MovementKind[], originIds: readonly number[]) {
  if (kinds.length === 0 && originIds.length === 0) return []
  const ids = types
    .filter((type) => (kinds.length === 0 || kinds.includes(movementKindOf(type))) && (originIds.length === 0 || originIds.includes(type.id)))
    .map((type) => type.id)
  return ids.length > 0 ? ids : null
}

const emptyPage = { items: [], total: 0 }

export function StockMovements() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFilters = useMemo(() => movementFiltersFrom(searchParams), [searchParams])
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const [query, setQuery] = useState("")
  const search = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS)
  const [itemKind, setItemKind] = useState<ItemKindFilter>(initialFilters.kind ?? "all")
  const itemFilter = initialFilters.kind && initialFilters.itemId ? { kind: initialFilters.kind, id: initialFilters.itemId } : null
  const [kinds, setKinds] = useState<MovementKind[]>([])
  const [originIds, setOriginIds] = useState<number[]>([])
  const [period, setPeriod] = useState<PeriodFilter>("all")
  const [sort, setSort] = useState<MovementSort>("date-desc")
  const [page, setPage] = useState(1)
  const [types, setTypes] = useState<MovementType[]>([])
  const [itemName, setItemName] = useState<{ id: string, name: string } | null>(null)
  const [viewing, setViewing] = useState<StockMovement | null>(null)

  const [previousSearch, setPreviousSearch] = useState(search)
  if (search !== previousSearch) {
    setPreviousSearch(search)
    setPage(1)
  }

  useEffect(() => {
    const controller = new AbortController()
    listMovementTypes(controller.signal).then(setTypes, () => {
      // sem os tipos, os filtros de movimentação e origem ficam indisponíveis; a lista continua funcionando
    })
    return () => controller.abort()
  }, [])

  const filterKind = itemFilter?.kind
  const filterItemId = itemFilter?.id
  useEffect(() => {
    if (!filterKind || !filterItemId) return
    const controller = new AbortController()
    getStockItem(filterKind, filterItemId, controller.signal).then(
      (item) => setItemName({ id: item.id, name: item.name }),
      () => setItemName(null),
    )
    return () => controller.abort()
  }, [filterKind, filterItemId])

  const typeIds = useMemo(() => typeIdsFor(types, kinds, originIds), [types, kinds, originIds])
  const effectiveKind = itemFilter?.kind ?? (itemKind === "all" ? undefined : itemKind)

  const load = useCallback(
    (signal: AbortSignal) => {
      if (typeIds === null) return Promise.resolve(emptyPage)
      return listStockMovements({
        page,
        limit: pageSize,
        search,
        itemKind: effectiveKind,
        itemId: filterItemId,
        typeIds,
        from: periodStart(period),
        sort,
      }, signal)
    },
    [page, pageSize, search, effectiveKind, filterItemId, typeIds, period, sort],
  )
  const { state, reload } = useRemotePage(load)
  const movements = useMemo<StockMovement[]>(() => (state.status === "success" ? state.page.items : []), [state])
  const total = state.status === "success" ? state.page.total : 0
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  if (state.status === "success" && !state.refreshing && page > pageCount) setPage(pageCount)

  const pageOf = useCallback((id: string) => (movements.some((movement) => movement.id === id) ? page : null), [movements, page])
  const { highlightedId } = useRecordHighlight(state.status === "success", pageOf, setPage)

  const activeFilterCount = (itemKind !== "all" && !itemFilter ? 1 : 0) + kinds.length + originIds.length + (period !== "all" ? 1 : 0)
  const filtered = search !== "" || activeFilterCount > 0 || itemFilter !== null

  const resetPage = <Value,>(setter: (value: Value) => void) => (value: Value) => {
    setter(value)
    setPage(1)
  }

  const clearItemFilter = () => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.delete("item")
      return next
    }, { replace: true })
    setItemName(null)
    setPage(1)
  }

  const clearFilters = () => {
    setItemKind("all")
    setKinds([])
    setOriginIds([])
    setPeriod("all")
    setPage(1)
  }
  const clearAll = () => {
    clearFilters()
    setQuery("")
    if (itemFilter) setSearchParams({}, { replace: true })
  }

  const originOptions = types.map((type) => ({ value: String(type.id), label: type.name }))
  const filterGroups: ToolbarFilterGroup[] = [
    ...(itemFilter ? [] : [{
      kind: "single" as const,
      id: "item-kind",
      label: "Tipo de item",
      options: itemKindOptions,
      value: itemKind,
      onChange: (value: string) => isItemKindFilter(value) && resetPage(setItemKind)(value),
    }]),
    { kind: "multiple", id: "movement-kind", label: "Movimentação", options: movementKindOptions, value: kinds, onChange: (values) => resetPage(setKinds)(values.filter(isMovementKind)) },
    ...(originOptions.length > 0 ? [{
      kind: "multiple" as const,
      id: "origin",
      label: "Origem / motivo",
      options: originOptions,
      value: originIds.map(String),
      onChange: (values: string[]) => resetPage(setOriginIds)(values.map(Number).filter(Number.isInteger)),
    }] : []),
    { kind: "single", id: "period", label: "Período", options: periodOptions, value: period, onChange: (value) => isPeriodFilter(value) && resetPage(setPeriod)(value) },
  ]

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Movimentações de estoque</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[479px]:w-full"
          to={newMovementHref(effectiveKind)}
        >
          <Plus aria-hidden="true" size={16} />
          Nova movimentação
        </Link>
      </header>

      <StockToolbar
        activeFilterCount={activeFilterCount}
        filterGroups={filterGroups}
        onClearFilters={clearFilters}
        onQueryChange={setQuery}
        onSortChange={resetPage(setSort)}
        query={query}
        searchId="movements-search"
        searchLabel="Buscar movimentações por código ou nome do item"
        searchPlaceholder="Buscar por código ou nome do item"
        searching={state.status === "success" && (state.refreshing || search !== query.trim())}
        sort={sort}
        sortOptions={sortOptions}
      />

      {itemFilter && (
        <div className="-mt-2 flex min-[1280px]:flex-none">
          <span className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-full border-[0.8px] border-regal-blue-primary bg-white py-1 pr-1 pl-3 text-[13px] text-regal-blue-primary">
            <span className="min-w-0 truncate">Item: <strong className="font-semibold">{itemName?.id === itemFilter.id ? itemName.name : "carregando…"}</strong></span>
            <button
              aria-label="Remover filtro de item"
              className="inline-flex size-6 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stratus-blue-primary"
              onClick={clearItemFilter}
              type="button"
            >
              <X aria-hidden="true" size={14} />
            </button>
          </span>
        </div>
      )}

      <section aria-labelledby="movements-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="movements-list-heading">Lista de movimentações</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && !state.refreshing && <>{total === 1 ? "1 movimentação encontrada" : `${total} movimentações encontradas`}, página {Math.min(page, pageCount)} de {pageCount}.</>}
        </p>
        <StockMovementsTable
          error={state.status === "error" ? state.error : null}
          filtered={filtered}
          highlightedId={highlightedId}
          loading={state.status === "loading"}
          movements={movements}
          onCapacityChange={setTableCapacity}
          onClearSearch={clearAll}
          onPageChange={setPage}
          onRetry={reload}
          onView={setViewing}
          page={Math.min(page, pageCount)}
          pageCount={pageCount}
          pageSize={pageSize}
          refreshing={state.status === "success" && state.refreshing}
        />
      </section>

      <StockMovementDetailsDialog movement={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}
