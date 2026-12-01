import { ConfirmDialog } from "./ConfirmDialog"

interface DiscardChangesDialogProps {
  open: boolean
  onDiscard: () => void
  onKeepEditing: () => void
}

export function DiscardChangesDialog({ open, onDiscard, onKeepEditing }: DiscardChangesDialogProps) {
  return (
    <ConfirmDialog
      cancelLabel="Continuar editando"
      confirmLabel="Descartar"
      description="Você tem dados não salvos que serão perdidos."
      onCancel={onKeepEditing}
      onConfirm={onDiscard}
      open={open}
      pending={false}
      pendingLabel="Descartando…"
      title="Descartar alterações?"
      tone="danger"
    />
  )
}
