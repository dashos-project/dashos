import { useEffect, useState } from "react"
import { listParts } from "../services/parts-api"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import type { PartOption } from "../types/part"

interface ActivePartsState {
  parts: PartOption[]
  // saldo físico (`estoqueAtual`) de todas as peças, inclusive inativas que já estejam na OS
  stock: ReadonlyMap<string, number>
  loading: boolean
  error: string | null
}

const emptyStock: ReadonlyMap<string, number> = new Map()

export function useActiveParts(enabled: boolean) {
  const [state, setState] = useState<ActivePartsState>({ parts: [], stock: emptyStock, loading: true, error: null })

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    listParts(controller.signal)
      .then((data) => setState({
        parts: data.filter((part) => part.active),
        stock: new Map(data.map((part) => [part.id, part.currentStock])),
        loading: false,
        error: null,
      }))
      .catch((error: unknown) => {
        const apiError = toApiError(error)
        if (!(apiError instanceof RequestCanceledError)) setState({ parts: [], stock: emptyStock, loading: false, error: apiError.message })
      })
    return () => controller.abort()
  }, [enabled])

  return state
}
