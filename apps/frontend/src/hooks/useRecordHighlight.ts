import { useCallback, useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router"

const HIGHLIGHT_DURATION_MS = 4000

export interface RecordHighlightState {
  highlightId: string
}

function highlightIdFrom(state: unknown) {
  if (typeof state !== "object" || state === null || !("highlightId" in state)) return null
  return typeof state.highlightId === "string" ? state.highlightId : null
}

// Enquanto não existem telas de visualização, o registro criado ou editado é mostrado na própria listagem:
// a página que o contém é aberta e a linha fica destacada por alguns segundos.
export function useRecordHighlight(ready: boolean, pageOf: (id: string) => number | null, setPage: (page: number) => void) {
  const location = useLocation()
  const navigate = useNavigate()
  const [highlightedId, setHighlightedId] = useState(() => highlightIdFrom(location.state))
  const [revealedId, setRevealedId] = useState<string | null>(null)

  const targetPage = ready && highlightedId ? pageOf(highlightedId) : null

  if (highlightedId && targetPage !== null && revealedId !== highlightedId) {
    setRevealedId(highlightedId)
    setPage(targetPage)
  }

  useEffect(() => {
    if (highlightIdFrom(location.state)) navigate(location, { replace: true, state: null })
  }, [location, navigate])

  useEffect(() => {
    if (!ready || !highlightedId) return
    const timer = window.setTimeout(() => setHighlightedId(null), HIGHLIGHT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [highlightedId, ready])

  useEffect(() => {
    if (!highlightedId || revealedId !== highlightedId) return
    const visible = [...document.querySelectorAll<HTMLElement>(`[data-record-id="${CSS.escape(highlightedId)}"]`)]
      .find((element) => element.offsetParent !== null)
    visible?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [highlightedId, revealedId])

  const highlight = useCallback((id: string) => {
    setRevealedId(null)
    setHighlightedId(id)
  }, [])

  return { highlightedId, highlight }
}
