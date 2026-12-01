import { z } from "zod"

// Sessão em sessionStorage: a API não oferece refresh token, então manter o JWT só em memória
// encerraria a sessão a cada recarregamento. A sessão termina ao fechar a aba ou expirar (1 dia).
const STORAGE_KEY = "dashos.session"

const sessionUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  profileName: z.string(),
})

const sessionSchema = z.discriminatedUnion("scope", [
  z.object({ scope: z.literal("full"), token: z.string().min(1), user: sessionUserSchema }),
  z.object({ scope: z.literal("password-change"), token: z.string().min(1), email: z.string() }),
])

export type SessionUser = z.infer<typeof sessionUserSchema>
export type Session = z.infer<typeof sessionSchema>
export type SessionEndReason = "expired" | "logout"

function readStoredSession(): Session | null {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY)
    if (!stored) return null
    const result = sessionSchema.safeParse(JSON.parse(stored))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

function writeStoredSession(session: Session | null) {
  try {
    if (session) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    else window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // sem acesso ao storage a sessão continua válida apenas em memória
  }
}

let currentSession = readStoredSession()
let lastEndReason: SessionEndReason | null = null
const listeners = new Set<() => void>()

function update(session: Session | null) {
  currentSession = session
  writeStoredSession(session)
  listeners.forEach((listener) => listener())
}

export function getSession() {
  return currentSession
}

export function getSessionToken() {
  return currentSession?.token ?? null
}

export function getLastSessionEndReason() {
  return lastEndReason
}

export function startSession(session: Session) {
  lastEndReason = null
  update(session)
}

export function endSession(reason: SessionEndReason) {
  if (!currentSession) return
  lastEndReason = reason
  update(null)
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
