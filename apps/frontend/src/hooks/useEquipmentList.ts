import { useMemo, useState } from "react"
import type { Equipment, EquipmentType } from "../types/equipment"

export interface EquipmentRow extends Equipment {
  clientName: string
}

export type EquipmentSort =
  | "code-asc"
  | "code-desc"
  | "name-asc"
  | "name-desc"
  | "client-asc"

export interface EquipmentFilters {
  types: EquipmentType[]
  brands: string[]
}

const emptyFilters: EquipmentFilters = { types: [], brands: [] }

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

function matchesQuery(item: EquipmentRow, query: string) {
  if (!query) return true
  const fields = [item.code, item.name, item.type, item.serialOrImei ?? "", item.clientName, item.brand, item.model, item.color]
  return fields.some((field) => normalize(field).includes(query))
}

function matchesFilters(item: EquipmentRow, filters: EquipmentFilters) {
  return (filters.types.length === 0 || filters.types.includes(item.type))
    && (filters.brands.length === 0 || filters.brands.includes(item.brand))
}

function compareText(a: string, b: string) {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true })
}

const comparators = {
  "code-asc": (a, b) => compareText(a.code, b.code),
  "code-desc": (a, b) => compareText(b.code, a.code),
  "name-asc": (a, b) => compareText(a.name, b.name) || compareText(a.code, b.code),
  "name-desc": (a, b) => compareText(b.name, a.name) || compareText(a.code, b.code),
  "client-asc": (a, b) => compareText(a.clientName, b.clientName) || compareText(a.code, b.code),
} satisfies Record<EquipmentSort, (a: EquipmentRow, b: EquipmentRow) => number>

export function useEquipmentList(items: EquipmentRow[], pageSize: number) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<EquipmentFilters>(emptyFilters)
  const [sort, setSort] = useState<EquipmentSort>("code-asc")
  const [page, setPage] = useState(1)
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)
  
  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    setPage((current) => Math.floor(((current - 1) * previousPageSize) / pageSize) + 1)
  }

  const results = useMemo(() => {
    const normalizedQuery = normalize(query)
    return items
      .filter((item) => matchesQuery(item, normalizedQuery) && matchesFilters(item, filters))
      .sort(comparators[sort])
  }, [items, query, filters, sort])

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFilterCount = filters.types.length + filters.brands.length

  return {
    query,
    filters,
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
    setFilters: (value: EquipmentFilters) => {
      setFilters(value)
      setPage(1)
    },
    setSort: (value: EquipmentSort) => {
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
      setPage(1)
    },
  }
}
