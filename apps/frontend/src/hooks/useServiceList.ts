import { useMemo, useState } from "react"
import type { EquipmentType } from "../types/equipment"
import type { Service } from "../types/service"

export type ServiceSort =
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc"

export interface ServiceFilters {
  equipmentTypes: EquipmentType[]
}

const emptyFilters: ServiceFilters = { equipmentTypes: [] }

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

function matchesQuery(service: Service, query: string) {
  if (!query) return true
  const fields = [service.name, service.description]
  return fields.some((field) => field !== null && normalize(field).includes(query))
}

function matchesFilters(filters: ServiceFilters) {
  return filters.equipmentTypes.length === 0
}

function compareNames(a: Service, b: Service) {
  return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
}

function comparePrices(a: Service, b: Service, direction: 1 | -1) {
  if (a.basePrice === b.basePrice) return compareNames(a, b)
  if (a.basePrice === null) return 1
  if (b.basePrice === null) return -1
  return (a.basePrice - b.basePrice) * direction
}

const comparators = {
  "name-asc": compareNames,
  "name-desc": (a, b) => compareNames(b, a),
  "price-asc": (a, b) => comparePrices(a, b, 1),
  "price-desc": (a, b) => comparePrices(a, b, -1),
} satisfies Record<ServiceSort, (a: Service, b: Service) => number>

export function useServiceList(services: Service[], pageSize: number) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<ServiceFilters>(emptyFilters)
  const [sort, setSort] = useState<ServiceSort>("name-asc")
  const [page, setPage] = useState(1)
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)

  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    setPage((current) => Math.floor(((current - 1) * previousPageSize) / pageSize) + 1)
  }

  const results = useMemo(() => {
    const normalizedQuery = normalize(query)
    return services
      .filter((service) => matchesQuery(service, normalizedQuery) && matchesFilters(filters))
      .sort(comparators[sort])
  }, [services, query, filters, sort])

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFilterCount = filters.equipmentTypes.length

  return {
    query,
    filters,
    sort,
    activeFilterCount,
    resultCount: results.length,
    pageItems,
    pageOf: (id: string) => {
      const index = results.findIndex((item) => String(item.id) === id)
      return index < 0 ? null : Math.floor(index / pageSize) + 1
    },
    page: currentPage,
    pageCount,
    setPage,
    setQuery: (value: string) => {
      setQuery(value)
      setPage(1)
    },
    setFilters: (value: ServiceFilters) => {
      setFilters(value)
      setPage(1)
    },
    setSort: (value: ServiceSort) => {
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
