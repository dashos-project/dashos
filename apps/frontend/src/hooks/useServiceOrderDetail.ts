import { useCallback, useEffect, useRef, useState } from "react"
import type { ApiError } from "../services/http/errors/api-errors"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import { getServiceOrder } from "../services/service-orders-api"
import type { ServiceOrderDetail } from "../types/service-order"
import { useToast } from "./useToast"

export type ServiceOrderDetailState =
  | { status: "loading" }
  | { status: "error"; error: ApiError }
  | { status: "success"; data: ServiceOrderDetail }

// Padrão das notificações do fluxo de OS: título curto com o resultado e descrição com o complemento.
export interface MutationFeedback {
  title: string
  description: string
  errorTitle?: string
}

export function apiErrorMessage(error: ApiError) {
  return error.serverMessage?.trim() || error.message
}

export function useServiceOrderDetail(orderId: string | undefined) {
  const { toast } = useToast()
  const [state, setState] = useState<ServiceOrderDetailState>({ status: "loading" })
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState(false)
  const lock = useRef(false)
  const activeId = useRef(orderId)

  useEffect(() => {
    activeId.current = orderId
  }, [orderId])

  useEffect(() => {
    if (!orderId) return

    let active = true
    const controller = new AbortController()
    const deferredStart = window.setTimeout(() => {
      setState({ status: "loading" })
      getServiceOrder(orderId, controller.signal)
        .then((data) => {
          if (active) setState({ status: "success", data })
        })
        .catch((error: unknown) => {
          const apiError = toApiError(error)
          if (active && !(apiError instanceof RequestCanceledError)) setState({ status: "error", error: apiError })
        })
    })

    return () => {
      active = false
      window.clearTimeout(deferredStart)
      controller.abort()
    }
  }, [orderId, attempt])

  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  const apply = useCallback((data: ServiceOrderDetail) => {
    if (activeId.current === data.id) setState({ status: "success", data })
  }, [])

  // Toda operação devolve o detalhe atualizado pela API; a tela só muda após a persistência.
  // Em conflito (409) ou erro inesperado, recarrega o estado real para não exibir dados obsoletos. Operações compostas
  // por várias chamadas usam `syncOnError`: uma falha no meio deixa as etapas anteriores gravadas, e a tela precisa
  // refletir o que de fato foi persistido.
  const mutate = useCallback(async (operation: () => Promise<ServiceOrderDetail>, success: MutationFeedback, options?: { syncOnError?: boolean }) => {
    if (lock.current) return false
    lock.current = true
    setPending(true)
    try {
      apply(await operation())
      toast({ variant: "success", title: success.title, description: success.description })
      return true
    } catch (error) {
      const apiError = toApiError(error)
      toast({ variant: "error", title: success.errorTitle ?? "Operação não concluída", description: apiErrorMessage(apiError) })
      if (orderId && (options?.syncOnError || apiError.status === 409 || apiError.status === 500)) {
        getServiceOrder(orderId).then(apply).catch(() => undefined)
      }
      return false
    } finally {
      lock.current = false
      setPending(false)
    }
  }, [apply, orderId, toast])

  // Ao navegar para outra OS, o detalhe anterior nunca é exibido enquanto o novo carrega.
  const current: ServiceOrderDetailState = state.status === "success" && state.data.id !== orderId ? { status: "loading" } : state

  return { state: current, reload, mutate, pending }
}
