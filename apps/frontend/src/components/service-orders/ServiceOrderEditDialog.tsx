import { useState, type FormEvent } from "react"
import { useDiscardGuard, useReportDirty } from "../../hooks/useDiscardGuard"
import { useEquipmentOpenOrder } from "../../hooks/useEquipmentOpenOrder"
import type { ServiceOrderLookups } from "../../hooks/useServiceOrderLookups"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { EditRecordDialog } from "../EditRecordDialog"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { formDialogClasses, formDialogScrollClasses, formFieldsPanelClasses } from "../ui/form-layout"
import {
  identificationFields,
  identificationSchema,
  serviceFields,
  serviceSchema,
  type IdentificationValues,
  type ServiceValues,
} from "./service-order-form-schema"
import { identificationFieldId, serviceFieldId } from "./service-order-fields"
import { ServiceOrderIdentificationFields } from "./ServiceOrderIdentificationFields"
import type { RequestQuickCreate } from "./ServiceOrderQuickCreate"
import { ServiceOrderServiceFields } from "./ServiceOrderServiceFields"

export type EditableStep = "identification" | "service"

const dialogTitles = {
  identification: "Editar identificação",
  service: "Editar serviço",
} satisfies Record<EditableStep, string>

const TITLE_ID = "edit-service-order-step-title"

interface DraftFormProps<Values> {
  initialValues: Values
  lookups: ServiceOrderLookups
  onQuickCreate: RequestQuickCreate
  onSave: (values: Values) => void
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}

function DraftActions({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button className={secondaryActionClasses} onClick={onCancel} type="button">Cancelar</button>
      <button className={primaryActionClasses} type="submit">Salvar alterações</button>
    </div>
  )
}

const panelClasses = cn(formFieldsPanelClasses, formDialogScrollClasses)

function IdentificationDraft({ initialValues, lookups, onQuickCreate, onSave, onCancel, onDirtyChange }: DraftFormProps<IdentificationValues>) {
  const [initial] = useState(initialValues)
  const form = useZodForm(identificationSchema, initial)
  const openOrder = useEquipmentOpenOrder(form.values.equipmentId)
  useReportDirty(form.isDirty, onDirtyChange)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const invalidField = form.validateFields(identificationFields) ?? (openOrder.status === "in-use" ? "equipmentId" : undefined)
    if (invalidField) {
      document.getElementById(identificationFieldId(invalidField))?.focus()
      return
    }
    onSave(form.values)
  }

  return (
    <form aria-labelledby={TITLE_ID} className={formDialogClasses} noValidate onSubmit={handleSubmit}>
      <div className={panelClasses}>
        <ServiceOrderIdentificationFields form={form} lookups={lookups} onQuickCreate={onQuickCreate} openOrder={openOrder} />
      </div>
      <DraftActions onCancel={onCancel} />
    </form>
  )
}

function ServiceDraft({ initialValues, lookups, onQuickCreate, onSave, onCancel, onDirtyChange }: DraftFormProps<ServiceValues>) {
  const [initial] = useState(initialValues)
  const form = useZodForm(serviceSchema, initial)
  useReportDirty(form.isDirty, onDirtyChange)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const invalidField = form.validateFields(serviceFields)
    if (invalidField) {
      document.getElementById(serviceFieldId(invalidField))?.focus()
      return
    }
    onSave(form.values)
  }

  return (
    <form aria-labelledby={TITLE_ID} className={formDialogClasses} noValidate onSubmit={handleSubmit}>
      <div className={panelClasses}>
        <ServiceOrderServiceFields form={form} lookups={lookups} onQuickCreate={onQuickCreate} />
      </div>
      <DraftActions onCancel={onCancel} />
    </form>
  )
}

interface ServiceOrderEditDialogProps {
  step: EditableStep | null
  identification: IdentificationValues
  service: ServiceValues
  lookups: ServiceOrderLookups
  onQuickCreate: RequestQuickCreate
  onSaveIdentification: (values: IdentificationValues) => void
  onSaveService: (values: ServiceValues) => void
  onClose: () => void
}

// edita uma cópia dos dados da etapa: só "Salvar alterações" atualiza a revisão; fechar ou cancelar descarta o rascunho,
// com confirmação quando ele foi alterado
export function ServiceOrderEditDialog({
  step,
  identification,
  service,
  lookups,
  onQuickCreate,
  onSaveIdentification,
  onSaveService,
  onClose,
}: ServiceOrderEditDialogProps) {
  const [dirty, setDirty] = useState(false)
  const { guard, dialogProps } = useDiscardGuard(dirty)
  const requestClose = () => guard(onClose)

  return (
    <>
      <EditRecordDialog
        onClose={requestClose}
        open={step !== null}
        returnFocusTo={step ? `review-${step}-edit` : undefined}
        title={step ? dialogTitles[step] : ""}
        titleId={TITLE_ID}
      >
        {step === "identification" && (
          <IdentificationDraft initialValues={identification} lookups={lookups} onCancel={requestClose} onDirtyChange={setDirty} onQuickCreate={onQuickCreate} onSave={onSaveIdentification} />
        )}
        {step === "service" && (
          <ServiceDraft initialValues={service} lookups={lookups} onCancel={requestClose} onDirtyChange={setDirty} onQuickCreate={onQuickCreate} onSave={onSaveService} />
        )}
      </EditRecordDialog>
      <DiscardChangesDialog {...dialogProps} />
    </>
  )
}
