import { useMemo, useState } from "react"
import type { Client, ClientPersonType } from "../types/client"

export type ClientSort = "name-asc" | "name-desc"

export interface ClientFilters {
  personTypes: ClientPersonType[]
}

const emptyFilters: ClientFilters = { personTypes: [] }

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

function digitsOf(text: string) {
  return text.replace(/\D/g, "")
}

const NUMERIC_QUERY = /^[\d\s.\-/()]+$/

function matchesQuery(client: Client, query: string) {
  if (!query) return true

  const textFields = [client.name, client.email, client.address.street, client.address.district, client.address.city]
  if (textFields.some((field) => field !== null && normalize(field).includes(query))) return true

  const numericQuery = NUMERIC_QUERY.test(query) ? digitsOf(query) : ""
  if (!numericQuery) return false
  return [client.document, client.primaryPhone, client.secondaryPhone].some((field) => field !== null && digitsOf(field).includes(numericQuery))
}

function matchesFilters(client: Client, filters: ClientFilters) {
  return filters.personTypes.length === 0 || (client.personType !== null && filters.personTypes.includes(client.personType))
}

function compareNames(a: Client, b: Client) {
  return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
}

const comparators = {
  "name-asc": compareNames,
  "name-desc": (a, b) => compareNames(b, a),
} satisfies Record<ClientSort, (a: Client, b: Client) => number>

export function useClientList(clients: Client[], pageSize: number) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<ClientFilters>(emptyFilters)
  const [sort, setSort] = useState<ClientSort>("name-asc")
  const [page, setPage] = useState(1)
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)

  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    setPage((current) => Math.floor(((current - 1) * previousPageSize) / pageSize) + 1)
  }

  const results = useMemo(() => {
    const normalizedQuery = normalize(query)
    return clients
      .filter((client) => matchesQuery(client, normalizedQuery) && matchesFilters(client, filters))
      .sort(comparators[sort])
  }, [clients, query, filters, sort])

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFilterCount = filters.personTypes.length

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
    setFilters: (value: ClientFilters) => {
      setFilters(value)
      setPage(1)
    },
    setSort: (value: ClientSort) => {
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
