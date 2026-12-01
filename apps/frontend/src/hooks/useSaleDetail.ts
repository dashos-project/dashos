import { useCallback, useEffect, useRef, useState } from "react"
import { getSale } from "../services/sales-api"
import type { ApiError } from "../services/http/errors/api-errors"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import type { SaleDetail } from "../types/sale"

export type SaleDetailState =
  | { status: "loading" }
  | { status: "error"; error: ApiError }
  | { status: "success"; data: SaleDetail }

export function useSaleDetail(saleId: string | undefined) {
  const [state, setState] = useState<SaleDetailState>({ status: "loading" })
  const [attempt, setAttempt] = useState(0)
  const activeSaleId = useRef(saleId)

  useEffect(() => {
    activeSaleId.current = saleId
  }, [saleId])

  useEffect(() => {
    if (!saleId) return

    let active = true
    const controller = new AbortController()

    const deferredStart = window.setTimeout(() => {
      setState({ status: "loading" })

      getSale(saleId, controller.signal)
        .then((data) => {
          if (!active) return
          setState({ status: "success", data })
        })
        .catch((err: unknown) => {
          if (!active) return
          const apiError = toApiError(err)
          if (apiError instanceof RequestCanceledError) return
          setState({ status: "error", error: apiError })
        })
    })

    return () => {
      active = false
      window.clearTimeout(deferredStart)
      controller.abort()
    }
  }, [saleId, attempt])

  const reload = useCallback(() => {
    setAttempt((c) => c + 1)
  }, [])

  const updateData = useCallback((data: SaleDetail) => {
    if (activeSaleId.current === data.sale.id) setState({ status: "success", data })
  }, [])

  const refresh = useCallback(async () => {
    if (!saleId) return null
    const data = await getSale(saleId)
    updateData(data)
    return data
  }, [saleId, updateData])

  return { state, reload, refresh, updateData }
}
