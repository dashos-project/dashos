import { useCallback, useEffect, useState } from "react"
import { RequestCanceledError, type ApiError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"

export type RemoteListState<Item> =
  | { status: "loading" }
  | { status: "error", error: ApiError }
  | { status: "success", items: Item[] }

export function useRemoteList<Item>(load: (signal: AbortSignal) => Promise<Item[]>) {
  const [state, setState] = useState<RemoteListState<Item>>({ status: "loading" })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const deferredStart = window.setTimeout(() => {
      load(controller.signal).then(
        (items) => setState({ status: "success", items }),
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

  const retry = useCallback(() => {
    setState({ status: "loading" })
    setAttempt((current) => current + 1)
  }, [])

  const updateItems = useCallback((update: (items: Item[]) => Item[]) => {
    setState((current) => (current.status === "success" ? { status: "success", items: update(current.items) } : current))
  }, [])

  return { state, retry, updateItems }
}
