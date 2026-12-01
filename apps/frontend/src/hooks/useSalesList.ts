import { useCallback, useEffect, useState } from "react"
import { getSalesSummary, listSales, type SalesSummaryFilters } from "../services/sales-api"
import type { SaleSort, SaleStatus, SaleType, SalesSummary } from "../types/sale"
import { useDebouncedValue } from "./useDebouncedValue"
import { useRemotePage } from "./useRemotePage"

export type SaleStatusFilter = "all" | SaleStatus
export type SaleTypeFilter = "all" | SaleType
export type SalePeriodFilter = "all" | "7" | "30" | "90"

const SEARCH_DEBOUNCE_MS = 350

export const DEFAULT_SALE_SORT: SaleSort = "date-desc"

// início do dia (fuso do navegador) de N-1 dias atrás: "últimos 7 dias" inclui hoje
function periodStart(period: SalePeriodFilter) {
  if (period === "all") return undefined
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - (Number(period) - 1))
  return date.toISOString()
}

export function useSalesList(pageSize: number) {
  const [query, setQuery] = useState("")
  const search = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS)
  const [status, setStatus] = useState<SaleStatusFilter>("all")
  const [type, setType] = useState<SaleTypeFilter>("all")
  const [period, setPeriod] = useState<SalePeriodFilter>("all")
  const [sort, setSort] = useState<SaleSort>(DEFAULT_SALE_SORT)
  const [page, setPage] = useState(1)

  const [previousSearch, setPreviousSearch] = useState(search)
  if (search !== previousSearch) {
    setPreviousSearch(search)
    setPage(1)
  }

  const load = useCallback(
    (signal: AbortSignal) => listSales({
      pagina: page,
      limite: pageSize,
      busca: search || undefined,
      status: status === "all" ? undefined : status,
      tipo: type === "all" ? undefined : type,
      dataInicio: periodStart(period),
      ordem: sort,
    }, signal).then(({ itens, total }) => ({ items: itens, total })),
    [page, pageSize, search, status, type, period, sort],
  )
  const { state, reload } = useRemotePage(load)
  const total = state.status === "success" ? state.page.total : 0
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  if (state.status === "success" && !state.refreshing && page > pageCount) setPage(pageCount)

  const withPageReset = <Value,>(setter: (value: Value) => void) => (value: Value) => {
    setter(value)
    setPage(1)
  }

  const activeFilterCount = (status !== "all" ? 1 : 0) + (type !== "all" ? 1 : 0) + (period !== "all" ? 1 : 0)

  const clearFilters = () => {
    setStatus("all")
    setType("all")
    setPeriod("all")
    setPage(1)
  }

  return {
    state,
    reload,
    items: state.status === "success" ? state.page.items : [],
    total,
    page: Math.min(page, pageCount),
    pageCount,
    setPage,
    query,
    setQuery,
    searching: state.status === "success" && (state.refreshing || search !== query.trim()),
    status,
    setStatus: withPageReset(setStatus),
    type,
    setType: withPageReset(setType),
    period,
    setPeriod: withPageReset(setPeriod),
    sort,
    setSort: withPageReset(setSort),
    activeFilterCount,
    filtered: search !== "" || activeFilterCount > 0,
    summaryFilters: { tipo: type === "all" ? undefined : type, dataInicio: periodStart(period) } satisfies SalesSummaryFilters,
    clearFilters,
    clearAll: () => {
      clearFilters()
      setQuery("")
    },
  }
}

type SalesSummaryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success", summary: SalesSummary }

// Os indicadores acompanham o tipo e o período selecionados, mas não o status nem a busca: cada card já representa um
// status e serve de atalho para filtrá-lo.
export function useSalesSummary({ tipo, dataInicio }: SalesSummaryFilters) {
  const [state, setState] = useState<SalesSummaryState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()
    const deferredStart = window.setTimeout(() => {
      setState({ status: "loading" })
      getSalesSummary({ tipo, dataInicio }, controller.signal).then(
        (summary) => setState({ status: "success", summary }),
        () => {
          if (!controller.signal.aborted) setState({ status: "error" })
        },
      )
    })
    return () => {
      window.clearTimeout(deferredStart)
      controller.abort()
    }
  }, [tipo, dataInicio])

  return state
}
