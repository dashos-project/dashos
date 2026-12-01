import { useSyncExternalStore } from "react"
import { getSession, subscribeSession } from "../services/auth/session"
import { PAYMENT_PROFILES } from "../utils/user-profile"

const ADMIN_PROFILE_NAME = "Admin"

export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession)
}

export function useIsAdmin() {
  const session = useSession()
  return session?.scope === "full" && session.user.profileName === ADMIN_PROFILE_NAME
}

export function useCanHandlePayments() {
  const session = useSession()
  return session?.scope === "full" && PAYMENT_PROFILES.includes(session.user.profileName)
}
