import { useEffect, useState } from "react"
import type { SelectOption } from "../components/ui/form-field"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import { listUsers } from "../services/users-api"
import { isAssignableTechnician } from "./useServiceOrderLookups"
import { useIsAdmin, useSession } from "./useSession"

// A API aceita como técnico responsável um usuário ativo com perfil Técnico ou Admin.
// A lista de usuários (GET /usuarios) só é acessível ao Admin; os demais podem assumir a OS.
export function useTechnicianOptions(enabled: boolean) {
  const session = useSession()
  const isAdmin = useIsAdmin()
  const currentUser = session?.scope === "full" ? session.user : null
  const [state, setState] = useState<{ options: SelectOption[], loading: boolean, error: string | null }>({ options: [], loading: true, error: null })

  useEffect(() => {
    if (!enabled || !currentUser) return
    const self = { value: currentUser.id, label: `${currentUser.name} (você)` }
    if (!isAdmin) {
      const timer = window.setTimeout(() => setState({ options: [self], loading: false, error: null }))
      return () => window.clearTimeout(timer)
    }

    const controller = new AbortController()
    listUsers(controller.signal)
      .then((users) => {
        const technicians = users
          .filter((user) => isAssignableTechnician(user) && user.id !== currentUser.id)
          .map((user) => ({ value: user.id, label: user.name }))
          .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"))
        setState({ options: [self, ...technicians], loading: false, error: null })
      })
      .catch((error: unknown) => {
        const apiError = toApiError(error)
        if (!(apiError instanceof RequestCanceledError)) setState({ options: [self], loading: false, error: "Não foi possível carregar a lista de técnicos." })
      })
    return () => controller.abort()
  }, [enabled, currentUser, isAdmin])

  return state
}
