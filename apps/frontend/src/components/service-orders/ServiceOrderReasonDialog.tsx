import { useState, type ReactNode } from "react"
import { ConfirmDialog } from "../ConfirmDialog"
import { TextareaField } from "../ui/form-field"

const MIN_LENGTH = 3
const MAX_LENGTH = 1000

interface ServiceOrderReasonDialogProps {
  open: boolean
  title: string
  description: ReactNode
  reasonLabel: string
  confirmLabel: string
  pendingLabel: string
  tone?: "default" | "danger"
  pending: boolean
  onConfirm: (reason: string) => Promise<boolean>
  onClose: () => void
}

export function ServiceOrderReasonDialog({ open, title, description, reasonLabel, confirmLabel, pendingLabel, tone, pending, onConfirm, onClose }: ServiceOrderReasonDialogProps) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")

  const close = () => {
    setReason("")
    setError("")
    onClose()
  }

  const confirm = async () => {
    const trimmed = reason.trim()
    if (trimmed.length < MIN_LENGTH) {
      setError(`Informe o motivo (mín. ${MIN_LENGTH} caracteres).`)
      document.getElementById("service-order-reason")?.focus()
      return
    }
    if (await onConfirm(trimmed)) close()
  }

  return (
    <ConfirmDialog
      confirmLabel={confirmLabel}
      description={(
        <div className="flex flex-col gap-4">
          <div className="m-0">{description}</div>
          <TextareaField
            disabled={pending}
            error={error}
            id="service-order-reason"
            label={reasonLabel}
            maxLength={MAX_LENGTH}
            onChange={(event) => {
              setReason(event.target.value)
              if (error) setError("")
            }}
            placeholder="Descreva o motivo"
            required
            value={reason}
          />
        </div>
      )}
      onCancel={close}
      onConfirm={() => void confirm()}
      open={open}
      pending={pending}
      pendingLabel={pendingLabel}
      title={title}
      tone={tone}
    />
  )
}
