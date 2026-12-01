import { useCallback, useState } from "react"
import { useNavigate } from "react-router"
import { signOut as requestSignOut } from "../services/auth-api"
import { endSession } from "../services/auth/session"
import { UnauthorizedError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import { useToast } from "./useToast"

export function useSignOut() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [signingOut, setSigningOut] = useState(false)

  const signOut = useCallback(async () => {
    setSigningOut(true)
    let confirmed = true
    try {
      await requestSignOut()
    } catch (error) {
      // token já recusado pela API equivale a sessão encerrada
      confirmed = toApiError(error) instanceof UnauthorizedError
    }

    endSession("logout")
    navigate("/login", { replace: true })
    if (!confirmed) {
      toast({
        variant: "info",
        title: "Sessão encerrada neste navegador",
        description: "Não foi possível confirmar o encerramento com o servidor. A sessão expira automaticamente em até 1 dia.",
      })
    }
  }, [navigate, toast])

  return { signOut, signingOut }
}
