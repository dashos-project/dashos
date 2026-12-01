import { useState } from "react"
import { useTechnicianOptions } from "../../hooks/useTechnicianOptions"
import { ConfirmDialog } from "../ConfirmDialog"
import { SelectField } from "../ui/form-field"

interface ServiceOrderTechnicianDialogProps {
  open: boolean
  title: string
  confirmLabel: string
  pendingLabel: string
  pending: boolean
  onConfirm: (technicianId: string, technicianName: string) => Promise<boolean>
  onClose: () => void
}

export function ServiceOrderTechnicianDialog({ open, title, confirmLabel, pendingLabel, pending, onConfirm, onClose }: ServiceOrderTechnicianDialogProps) {
  const [technicianId, setTechnicianId] = useState("")
  const [error, setError] = useState("")
  const technicians = useTechnicianOptions(open)

  const close = () => {
    setTechnicianId("")
    setError("")
    onClose()
  }

  const confirm = async () => {
    if (!technicianId) {
      setError("Selecione o técnico responsável.")
      return
    }
    const name = technicians.options.find((option) => option.value === technicianId)?.label ?? ""
    if (await onConfirm(technicianId, name)) close()
  }

  return (
    <ConfirmDialog
      confirmLabel={confirmLabel}
      description={(
        <div className="flex flex-col gap-4">
          <p className="m-0">Esta OS ainda não tem técnico responsável. Selecione quem fará o atendimento para continuar.</p>
          <SelectField
            disabled={pending || technicians.loading}
            error={error || technicians.error || undefined}
            id="service-order-technician"
            label="Técnico responsável"
            loading={technicians.loading}
            onValueChange={(value) => {
              setTechnicianId(value)
              setError("")
            }}
            options={technicians.options}
            placeholder="Selecione"
            required
            value={technicianId}
          />
        </div>
      )}
      onCancel={close}
      onConfirm={() => void confirm()}
      open={open}
      pending={pending}
      pendingLabel={pendingLabel}
      title={title}
    />
  )
}
