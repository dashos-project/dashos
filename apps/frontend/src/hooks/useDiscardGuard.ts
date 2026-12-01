import { useCallback, useEffect, useState } from "react"

// Saídas que não passam pelo roteador (fechar modal, drawer ou botão Cancelar): com alterações pendentes,
// a saída fica suspensa até o usuário confirmar o descarte.
export function useDiscardGuard(dirty: boolean) {
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null)

  const guard = useCallback((leave: () => void) => {
    if (dirty) setPendingLeave(() => leave)
    else leave()
  }, [dirty])

  const discard = () => {
    setPendingLeave(null)
    pendingLeave?.()
  }

  return {
    guard,
    dialogProps: {
      open: pendingLeave !== null,
      onDiscard: discard,
      onKeepEditing: () => setPendingLeave(null),
    },
  }
}

// Formulários renderizados dentro de um modal informam ao dono do modal se possuem alterações pendentes.
export function useReportDirty(dirty: boolean, onDirtyChange: ((dirty: boolean) => void) | undefined) {
  useEffect(() => {
    if (!onDirtyChange) return
    onDirtyChange(dirty)
    return () => onDirtyChange(false)
  }, [dirty, onDirtyChange])
}
