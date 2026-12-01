import { useMemo, useState } from "react"
import type { User, UserRole } from "../types/user"

export type UserSort = "name-asc" | "name-desc"

export interface UserFilters {
  roles: UserRole[]
}

const emptyFilters: UserFilters = { roles: [] }

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

function digitsOf(text: string) {
  return text.replace(/\D/g, "")
}

const NUMERIC_QUERY = /^[\d\s.\-/()]+$/

function matchesQuery(user: User, query: string) {
  if (!query) return true

  const textFields = [user.name, user.role ?? user.profileName, user.email]
  if (textFields.some((field) => normalize(field).includes(query))) return true

  const numericQuery = NUMERIC_QUERY.test(query) ? digitsOf(query) : ""
  return numericQuery !== "" && user.phone !== null && digitsOf(user.phone).includes(numericQuery)
}

function matchesFilters(user: User, filters: UserFilters) {
  return filters.roles.length === 0 || (user.role !== null && filters.roles.includes(user.role))
}

function compareNames(a: User, b: User) {
  return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
}

const comparators = {
  "name-asc": compareNames,
  "name-desc": (a, b) => compareNames(b, a),
} satisfies Record<UserSort, (a: User, b: User) => number>

export function useUserList(users: User[], pageSize: number) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<UserFilters>(emptyFilters)
  const [sort, setSort] = useState<UserSort>("name-asc")
  const [page, setPage] = useState(1)
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)

  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    setPage((current) => Math.floor(((current - 1) * previousPageSize) / pageSize) + 1)
  }

  const results = useMemo(() => {
    const normalizedQuery = normalize(query)
    return users
      .filter((user) => matchesQuery(user, normalizedQuery) && matchesFilters(user, filters))
      .sort(comparators[sort])
  }, [users, query, filters, sort])

  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeFilterCount = filters.roles.length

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
    setFilters: (value: UserFilters) => {
      setFilters(value)
      setPage(1)
    },
    setSort: (value: UserSort) => {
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
