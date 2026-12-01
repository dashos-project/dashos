import { ArrowLeft, LoaderCircle } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { Link, useNavigate } from "react-router"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useReportDirty } from "../../hooks/useDiscardGuard"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { createService, updateService } from "../../services/services-api"
import type { Service } from "../../types/service"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { digitsOnly, formatCurrencyInput } from "../../utils/br-formats"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection, TextareaField, TextField } from "../ui/form-field"
import { formCardClasses, formDialogClasses, formDialogFieldsetClasses, formDialogScrollClasses, formFieldsPanelClasses } from "../ui/form-layout"
import {
  DEFAULT_REPAIR_TIME,
  emptyServiceForm,
  serviceApiFields,
  serviceFormSchema,
  toCreateServicePayload,
  toServiceFormValues,
  toUpdateServicePayload,
  type ServiceFormField,
} from "./service-form-schema"
import { RepairTimeField } from "./RepairTimeField"

const fields = ["name", "description", "basePrice", "warrantyDays", "repairTime"] satisfies ServiceFormField[]

const compactHeightClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-4"

const fieldId = (field: ServiceFormField) => `service-${field}`

const DUPLICATED_NAME_MESSAGE = "Já existe um serviço cadastrado com este nome."

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function fieldErrorsFrom(error: ApiError): Partial<Record<ServiceFormField, string>> {
  if (error instanceof ConflictError) return { name: DUPLICATED_NAME_MESSAGE }
  if (error instanceof ValidationError) return mapApiFieldErrors(error.fields, serviceApiFields, "A API não aceitou este valor. Revise o campo.")
  return {}
}

interface NewServiceFormProps {
  editing?: {
    service: Service
    onSave: (service: Service) => void
    onCancel: () => void
  }
  quickCreate?: {
    initialName: string
    onCreated: (service: Service) => void
    onCancel: () => void
    onDirtyChange?: (dirty: boolean) => void
  }
}

export function NewServiceForm({ editing, quickCreate }: NewServiceFormProps) {
  const navigate = useNavigate()
  const inDialog = Boolean(editing || quickCreate)
  const form = useZodForm(
    serviceFormSchema,
    editing ? toServiceFormValues(editing.service) : quickCreate ? { ...emptyServiceForm, name: quickCreate.initialName } : emptyServiceForm,
  )
  useReportDirty(form.isDirty, quickCreate?.onDirtyChange)
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)

  const bind = (field: ServiceFormField, format?: (value: string) => string) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    autoComplete: "off",
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      form.setValue(field, format ? format(event.target.value) : event.target.value)
    },
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // no cadastro rápido o formulário fica num portal dentro de outro formulário, e o submit propagaria pela árvore do React
    event.stopPropagation()
    if (submitting) return

    const invalidField = form.validateFields(fields)
    if (invalidField) {
      focusElement(fieldId(invalidField))
      return
    }

    let save: () => Promise<Service>
    if (editing) {
      const changes = toUpdateServicePayload(editing.service, form.values)
      if (Object.keys(changes).length === 0) {
        toast({ variant: "info", title: "Nenhuma alteração", description: "Os dados do serviço não foram alterados." })
        editing.onCancel()
        return
      }
      save = () => updateService(editing.service.id, changes)
    } else {
      const payload = toCreateServicePayload(form.values)
      save = () => createService(payload)
    }

    setSubmitting(true)

    let result: { service: Service } | { error: ApiError }
    try {
      result = { service: await save() }
    } catch (error) {
      result = { error: toApiError(error) }
    }

    flushSync(() => {
      setSubmitting(false)
      if ("service" in result && !editing) form.reset()
    })

    if ("service" in result) {
      if (editing) {
        editing.onSave(result.service)
        toast({
          variant: "success",
          title: "Serviço atualizado!",
          description: <>As alterações em <strong className="font-semibold">{result.service.name}</strong> foram salvas.</>,
        })
        return
      }
      toast({
        variant: "success",
        title: "Serviço cadastrado!",
        description: <>O serviço <strong className="font-semibold">{result.service.name}</strong> foi criado com sucesso!</>,
      })
      if (quickCreate) {
        quickCreate.onCreated(result.service)
        return
      }
      navigate("/servicos", { state: { highlightId: String(result.service.id) } satisfies RecordHighlightState })
      return
    }

    const fieldErrors = fieldErrorsFrom(result.error)
    form.setFieldErrors(fieldErrors)
    const firstInvalidField = fields.find((field) => field in fieldErrors)
    if (firstInvalidField) focusElement(fieldId(firstInvalidField))

    const serviceName = editing ? editing.service.name : form.values.name.trim()
    toast({
      variant: "error",
      title: editing ? "Falha ao salvar" : "Falha no cadastro",
      description: (
        <>
          Não foi possível {editing ? "salvar" : "criar"} o serviço <strong className="font-medium">{serviceName}</strong>.
          <br />
          {result.error instanceof ConflictError ? DUPLICATED_NAME_MESSAGE : result.error.message}
        </>
      ),
    })
  }

  return (
    <form
      aria-busy={submitting}
      aria-labelledby={editing ? "edit-service-title" : quickCreate ? "quick-service-title" : "new-service-title"}
      className={inDialog ? formDialogClasses : formCardClasses}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <fieldset className={cn("m-0 flex min-w-0 flex-col border-0 p-0", inDialog && formDialogFieldsetClasses)} disabled={submitting}>
        <legend className="sr-only">Dados do serviço</legend>

        <div className={cn(formFieldsPanelClasses, inDialog && formDialogScrollClasses)}>
          <FormSection className={compactHeightClasses} id="service-data" title="Dados do serviço">
            <div className={cn("flex min-w-0 flex-col gap-6", compactHeightClasses)}>
              <TextField {...bind("name")} label="Nome" placeholder="Digite o nome do serviço" required />

              <TextareaField
                {...bind("description")}
                controlClassName="min-[768px]:min-h-[136px] [@media(min-width:1280px)_and_(max-height:799px)]:min-h-24"
                label="Descrição"
                placeholder="Digite a descrição do serviço..."
                required
                rows={4}
              />

              <div className={cn("grid gap-6 @min-[560px]/fields:grid-cols-3", compactHeightClasses)}>
                <TextField {...bind("basePrice", formatCurrencyInput)} inputMode="numeric" label="Valor base" placeholder="R$ 00,00" required />
                <TextField {...bind("warrantyDays", digitsOnly)} inputMode="numeric" label="Garantia (em dias)" placeholder="Ex.: 20 dias" required />
                <RepairTimeField
                  error={form.visibleError("repairTime")}
                  id={fieldId("repairTime")}
                  name="repairTime"
                  onBlur={() => form.blur("repairTime")}
                  onUnitChange={(unit) => {
                    form.setValue("repairUnit", unit)
                    form.setValue("repairTime", DEFAULT_REPAIR_TIME)
                  }}
                  onValueChange={(value) => form.setValue("repairTime", digitsOnly(value))}
                  unit={form.values.repairUnit}
                  value={form.values.repairTime}
                />
              </div>
            </div>
          </FormSection>
        </div>
      </fieldset>

      <div className="flex items-center justify-between gap-3">
        {editing || quickCreate ? (
          <button className={secondaryActionClasses} disabled={submitting} onClick={(editing ?? quickCreate)?.onCancel} type="button">Cancelar</button>
        ) : (
          <Link className={secondaryActionClasses} to="/servicos">
            <ArrowLeft aria-hidden="true" size={18} />
            Voltar
          </Link>
        )}
        <button aria-disabled={submitting || undefined} className={primaryActionClasses} type="submit">
          {submitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
              {editing ? "Salvando…" : "Criando…"}
            </>
          ) : editing ? "Salvar alterações" : "Criar"}
        </button>
      </div>
    </form>
  )
}
