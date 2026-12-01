import { Navigate } from "react-router"
import { AuthScreen } from "../components/auth/AuthScreen"
import { ChangePasswordForm } from "../components/auth/ChangePasswordForm"
import type { LoginRedirectState } from "../components/auth/RequireSession"
import { useSession } from "../hooks/useSession"
import { getLastSessionEndReason } from "../services/auth/session"

export function ChangePassword() {
  const session = useSession()

  if (!session) {
    const state: LoginRedirectState = { sessionExpired: getLastSessionEndReason() === "expired" }
    return <Navigate replace state={state} to="/login" />
  }

  if (session.scope === "full") return <Navigate replace to="/" />

  return (
    <AuthScreen>
      <ChangePasswordForm email={session.email} />
    </AuthScreen>
  )
}
