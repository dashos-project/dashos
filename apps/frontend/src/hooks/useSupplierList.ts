import { useMemo, useState } from "react"
import type { Supplier } from "../types/supplier"

export type SupplierSort = "name-asc" | "name-desc"

export type SupplierStatus = "active" | "inactive"

export interface SupplierFilters {
  statuses: SupplierStatus[]
}

const emptyFilters: SupplierFilters = { statuses: [] }

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

function digitsOf(text: string) {
  return text.replace(/\D/g, "")
}

const NUMERIC_QUERY = /^[\d\s.\-/()]+$/

function matchesQuery(supplier: Supplier, query: string) {
  if (!query) return true

  const textFields = [supplier.tradeName, supplier.contactPerson, supplier.address.street, supplier.address.district, supplier.address.city]
  if (textFields.some((field) => field !== null && normalize(field).includes(query))) return true

  const numericQuery = NUMERIC_QUERY.test(query) ? digitsOf(query) : ""
  if (!numericQuery) return false
  return [supplier.cnpj, supplier.phone].some((field) => field !== null && digitsOf(field).includes(numericQuery))
}

function matchesFilters(supplier: Supplier, filters: SupplierFilters) {
  return filters.statuses.length === 0 || filters.statuses.includes(supplier.active ? "active" : "inactive")
}

function compareNames(a: Supplier, b: Supplier) {
  return a.tradeName.localeCompare(b.tradeName, "pt-BR", { sensitivity: "base" })
}

const comparators = {
  "name-asc": compareNames,
  "name-desc": (a, b) => compareNames(b, a),
} satisfies Record<SupplierSort, (a: Supplier, b: Supplier) => number>

export function useSupplierList(pageSize: number) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<SupplierFilters>(emptyFilters)
  const [sort, setSort] = useState<SupplierSort>("name-asc")
  const [page, setPage] = useState(1)
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)

  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    setPage((current) => Math.floor(((current - 1) * previousPageSize) / pageSize) + 1)
  }

  const results = useMemo(() => {
    const normalizedQuery = normalize(query)
    return suppliers
      .filter((supplier) => matchesQuery(supplier, normalizedQuery) && matchesFilters(supplier, filters))
      .sort(comparators[sort])
  }, [suppliers, query, filters, sort])

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFilterCount = filters.statuses.length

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
    setSuppliers,
    page: currentPage,
    pageCount,
    setPage,
    setQuery: (value: string) => {
      setQuery(value)
      setPage(1)
    },
    setFilters: (value: SupplierFilters) => {
      setFilters(value)
      setPage(1)
    },
    setSort: (value: SupplierSort) => {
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
