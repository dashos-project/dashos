import { useMemo, useState } from "react"
import { matchesCategory, type ServiceOrderCategory } from "../components/service-orders/service-order-stages"
import type { ServiceOrder, ServiceOrderKind, ServiceOrderStage } from "../types/service-order"
import { digitsOnly } from "../utils/br-formats"

export type ServiceOrderSort =
  | "execution-first"
  | "created-desc"
  | "created-asc"
  | "number-asc"
  | "number-desc"
  | "client-asc"
  | "client-desc"
  | "value-desc"
  | "value-asc"

export interface ServiceOrderFilters {
  stages: ServiceOrderStage[]
  kinds: ServiceOrderKind[]
}

const emptyFilters: ServiceOrderFilters = { stages: [], kinds: [] }

export const DEFAULT_SERVICE_ORDER_SORT: ServiceOrderSort = "execution-first"

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

// a partir de 3 dígitos, a busca também compara CPF/CNPJ e telefones do cliente só pelos números, com ou sem formatação
const MIN_DOCUMENT_DIGITS = 3

function matchesQuery(order: ServiceOrder, query: string) {
  if (!query) return true
  const textMatch = [order.code, order.number === null ? null : String(order.number), order.client, order.equipment, order.technician]
    .some((field) => field !== null && normalize(field).includes(query))
  if (textMatch) return true
  const queryDigits = digitsOnly(query)
  return queryDigits.length >= MIN_DOCUMENT_DIGITS
    && [order.clientDocument, ...order.clientPhones].some((field) => field !== null && digitsOnly(field).includes(queryDigits))
}

// códigos personalizados não têm número; a comparação numérica do texto ordena OS-000009 antes de OS-000010
function compareCodes(a: ServiceOrder, b: ServiceOrder) {
  return a.code.localeCompare(b.code, "pt-BR", { numeric: true, sensitivity: "base" })
}

function matchesFilters(order: ServiceOrder, filters: ServiceOrderFilters) {
  return (filters.stages.length === 0 || (order.stage !== null && filters.stages.includes(order.stage)))
    && (filters.kinds.length === 0 || filters.kinds.includes(order.kind))
}

function compareValues(a: number | null, b: number | null, direction: 1 | -1) {
  if (a === null) return b === null ? 0 : 1
  if (b === null) return -1
  return (a - b) * direction
}

function compareCreation(a: ServiceOrder, b: ServiceOrder) {
  return (Date.parse(a.createdAt) - Date.parse(b.createdAt)) || compareCodes(a, b)
}

function priorityRank(order: ServiceOrder) {
  if (order.stage === "execucao") return 0
  if (order.stage === "finalizado" || order.stage === "cancelado") return 2
  return 1
}

const comparators = {
  "execution-first": (a, b) => (priorityRank(a) - priorityRank(b)) || compareCreation(b, a),
  "created-desc": (a, b) => compareCreation(b, a),
  "created-asc": compareCreation,
  "number-asc": compareCodes,
  "number-desc": (a, b) => compareCodes(b, a),
  "client-asc": (a, b) => a.client.localeCompare(b.client, "pt-BR", { sensitivity: "base" }),
  "client-desc": (a, b) => b.client.localeCompare(a.client, "pt-BR", { sensitivity: "base" }),
  "value-desc": (a, b) => compareValues(a.value, b.value, -1),
  "value-asc": (a, b) => compareValues(a.value, b.value, 1),
} satisfies Record<ServiceOrderSort, (a: ServiceOrder, b: ServiceOrder) => number>

export function useServiceOrderList(orders: ServiceOrder[], pageSize: number) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<ServiceOrderFilters>(emptyFilters)
  const [category, setCategory] = useState<ServiceOrderCategory | null>(null)
  const [sort, setSort] = useState<ServiceOrderSort>(DEFAULT_SERVICE_ORDER_SORT)
  const [page, setPage] = useState(1)
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)

  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    setPage((current) => Math.floor(((current - 1) * previousPageSize) / pageSize) + 1)
  }

  const results = useMemo(() => {
    const normalizedQuery = normalize(query)
    const now = new Date()
    return orders
      .filter((order) => (category === null || matchesCategory(order, category, now)) && matchesQuery(order, normalizedQuery) && matchesFilters(order, filters))
      .sort(comparators[sort])
  }, [orders, query, filters, category, sort])

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFilterCount = filters.stages.length + filters.kinds.length

  return {
    query,
    filters,
    category,
    sort,
    activeFilterCount,
    resultCount: results.length,
    pageItems,
    pageOf: (id: string) => {
      const index = results.findIndex((item) => item.id === id)
      return index < 0 ? null : Math.floor(index / pageSize) + 1
    },
    page: currentPage,
    pageCount,
    setPage,
    setQuery: (value: string) => {
      setQuery(value)
      setPage(1)
    },
    setFilters: (value: ServiceOrderFilters) => {
      setFilters(value)
      setPage(1)
    },
    // clicar no KPI já selecionado remove o filtro e volta a exibir todas as categorias
    toggleCategory: (value: ServiceOrderCategory) => {
      setCategory((current) => (current === value ? null : value))
      setPage(1)
    },
    setSort: (value: ServiceOrderSort) => {
      setSort(value)
      setPage(1)
    },
    clearFilters: () => {
      setFilters(emptyFilters)
      setPage(1)
    },
    clearAll: () => {
      setQuery("")
      setFilters(emptyFilters)
      setCategory(null)
      setPage(1)
    },
  }
}
