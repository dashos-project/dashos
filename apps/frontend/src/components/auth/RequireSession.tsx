import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router"
import { useSession } from "../../hooks/useSession"
import { getLastSessionEndReason } from "../../services/auth/session"

export interface LoginRedirectState {
  from?: string
  sessionExpired?: boolean
}

export function RequireSession({ children }: { children: ReactNode }) {
  const session = useSession()
  const location = useLocation()

  if (!session) {
    const state: LoginRedirectState = {
      from: `${location.pathname}${location.search}${location.hash}`,
      sessionExpired: getLastSessionEndReason() === "expired",
    }
    return <Navigate replace state={state} to="/login" />
  }

  if (session.scope === "password-change") return <Navigate replace to="/trocar-senha" />

  return children
}
