import { useEffect, useState } from "react"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import { listServices } from "../services/services-api"
import type { Service } from "../types/service"

export function useActiveServices(enabled: boolean) {
  const [state, setState] = useState<{ services: Service[], loading: boolean, error: string | null }>({ services: [], loading: true, error: null })

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    listServices(controller.signal)
      .then((data) => setState({ services: data.filter((item) => item.active), loading: false, error: null }))
      .catch((error: unknown) => {
        const apiError = toApiError(error)
        if (!(apiError instanceof RequestCanceledError)) setState({ services: [], loading: false, error: apiError.message })
      })
    return () => controller.abort()
  }, [enabled])

  const add = (service: Service) => setState((current) => ({ ...current, services: [...current.services, service] }))

  return { ...state, add }
}
