import { useState } from "react"
import { ConfirmDialog } from "../ConfirmDialog"
import { TextareaField } from "../ui/form-field"

interface CancelSaleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmCancel: (motivo: string) => Promise<boolean>
}

export function CancelSaleDialog({
  open,
  onOpenChange,
  onConfirmCancel,
}: CancelSaleDialogProps) {
  const [motivo, setMotivo] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")

  const handleConfirm = async () => {
    const trimmed = motivo.trim()
    if (trimmed.length < 3) {
      setErrorMsg("O motivo deve ter pelo menos 3 caracteres.")
      return
    }
    setErrorMsg("")
    setSubmitting(true)
    try {
      const succeeded = await onConfirmCancel(trimmed)
      if (!succeeded) return
      setMotivo("")
      onOpenChange(false)
    } finally {
      setSubmitting(false)
    }
  }

  const isValid = motivo.trim().length >= 3 && motivo.trim().length <= 1000

  return (
    <ConfirmDialog
      confirmLabel="Sim, cancelar venda"
      description={(
        <div className="flex flex-col gap-3">
          <p className="m-0 text-sm leading-5 text-soft-black">
            Tem certeza que deseja cancelar esta venda? Esta ação reverterá as baixas de estoque e não poderá ser desfeita.
          </p>
          <TextareaField
            error={errorMsg || undefined}
            id="cancel-motivo"
            label="Motivo do cancelamento"
            maxLength={1000}
            onChange={(e) => {
              setMotivo(e.target.value)
              if (errorMsg) setErrorMsg("")
            }}
            placeholder="Explique o motivo do cancelamento"
            rows={3}
            value={motivo}
          />
        </div>
      )}
      onCancel={() => {
        setMotivo("")
        setErrorMsg("")
        onOpenChange(false)
      }}
      onConfirm={() => {
        if (isValid) {
          void handleConfirm()
        } else {
          setErrorMsg("O motivo deve ter pelo menos 3 caracteres.")
        }
      }}
      open={open}
      pending={submitting}
      pendingLabel="Cancelando venda..."
      title="Cancelar venda?"
      tone="danger"
    />
  )
}
