import { useEffect, useRef } from "react"
import { useLocation, useNavigate } from "react-router"
import { useToast } from "./useToast"

export interface LoginSuccessState {
  loginSucceeded: true
}

export const loginSuccessState: LoginSuccessState = { loginSucceeded: true }

function isLoginSuccessState(state: unknown): state is LoginSuccessState {
  return typeof state === "object" && state !== null && "loginSucceeded" in state && state.loginSucceeded === true
}

export function useLoginSuccessToast() {
  const location = useLocation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const handledKey = useRef<string | null>(null)

  useEffect(() => {
    if (!isLoginSuccessState(location.state) || handledKey.current === location.key) return

    handledKey.current = location.key
    toast({ variant: "success", title: "Login efetuado com sucesso!" })
    navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: null })
  }, [location, navigate, toast])
}
