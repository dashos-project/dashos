import { useCallback, useEffect, useState } from "react"
import { RequestCanceledError, type ApiError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"

export interface RemotePage<Item> {
  items: Item[]
  total: number
}

export type RemotePageState<Item> =
  | { status: "loading" }
  | { status: "error", error: ApiError }
  | { status: "success", page: RemotePage<Item>, refreshing: boolean }

// Lista paginada no servidor. Cada mudança de `load` (página, filtros, busca) cancela a requisição anterior;
// enquanto a nova chega, a página atual continua visível (refreshing) para a tabela não piscar.
export function useRemotePage<Item>(load: (signal: AbortSignal) => Promise<RemotePage<Item>>) {
  const [state, setState] = useState<RemotePageState<Item>>({ status: "loading" })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const deferredStart = window.setTimeout(() => {
      setState((current) => (current.status === "success" ? { ...current, refreshing: true } : { status: "loading" }))
      load(controller.signal).then(
        (page) => setState({ status: "success", page, refreshing: false }),
        (error: unknown) => {
          const apiError = toApiError(error)
          if (!(apiError instanceof RequestCanceledError)) setState({ status: "error", error: apiError })
        },
      )
    })
    return () => {
      window.clearTimeout(deferredStart)
      controller.abort()
    }
  }, [load, attempt])

  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  const updateItems = useCallback((update: (items: Item[]) => Item[]) => {
    setState((current) => (current.status === "success" ? { ...current, page: { ...current.page, items: update(current.page.items) } } : current))
  }, [])

  return { state, reload, updateItems }
}
