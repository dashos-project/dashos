import { ArrowLeft, ArrowRight } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { Link, useNavigate } from "react-router"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useCepAutofill } from "../../hooks/useCepAutofill"
import { useReportDirty } from "../../hooks/useDiscardGuard"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { createClient, updateClient } from "../../services/clients-api"
import type { Client } from "../../types/client"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { brazilianStates } from "../../utils/brazilian-states"
import { formatCep, formatCpfCnpj, formatPhone } from "../../utils/br-formats"
import { CepField } from "../CepField"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection, SelectField, TextareaField, TextField } from "../ui/form-field"
import { formDialogClasses, formDialogFieldsetClasses, formDialogScrollClasses, formScrollbarClasses } from "../ui/form-layout"
import { StepProgress } from "../ui/step-progress"
import {
  clientFormSchema,
  clientApiFields,
  emptyClientForm,
  toCreateClientPayload,
  toClientFormValues,
  toUpdateClientPayload,
  type ClientFormField,
} from "./client-form-schema"

const WIDE_LAYOUT_QUERY = "(min-width: 1280px)"

const steps = [
  { label: "Identificação", fields: ["name", "document"] },
  { label: "Contato", fields: ["primaryPhone", "secondaryPhone", "email"] },
  { label: "Endereço", fields: ["cep", "street", "number", "complement", "district", "city", "state", "notes"] },
] satisfies { label: string, fields: ClientFormField[] }[]

const stepLabels = steps.map((step) => step.label)
const allFields = steps.flatMap((step) => step.fields)
const lastStep = steps.length - 1

const sectionIds = ["client-identification", "client-contact", "client-address"]

const stateOptions = brazilianStates.map((state) => ({ value: state.code, label: state.code }))

const compactSectionClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-3"

const fieldId = (field: ClientFormField) => `client-${field}`

const DUPLICATED_CLIENT_MESSAGE = "Já existe um cliente cadastrado com este CPF/CNPJ."
const INCOMPATIBLE_DOCUMENT_MESSAGE = "O CPF/CNPJ não é compatível com o tipo de pessoa informado."

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function fieldErrorsFrom(error: ApiError): Partial<Record<ClientFormField, string>> {
  if (error instanceof ConflictError) return { document: DUPLICATED_CLIENT_MESSAGE }
  if (error instanceof ValidationError) {
    const fieldErrors = mapApiFieldErrors(error.fields, clientApiFields, "A API não aceitou este valor. Revise o campo.")
    if (Object.keys(fieldErrors).length > 0) return fieldErrors
    if (error.status === 400) return { document: INCOMPATIBLE_DOCUMENT_MESSAGE }
  }
  return {}
}

interface NewClientFormProps {
  editing?: {
    client: Client
    onSave: (client: Client) => void
    onCancel: () => void
  }
  quickCreate?: {
    initialName: string
    onCreated: (client: Client) => void
    onCancel: () => void
    onDirtyChange?: (dirty: boolean) => void
  }
}

export function NewClientForm({ editing, quickCreate }: NewClientFormProps) {
  const navigate = useNavigate()
  const inDialog = Boolean(editing || quickCreate)
  const onCancel = editing?.onCancel ?? quickCreate?.onCancel
  const form = useZodForm(
    clientFormSchema,
    editing ? toClientFormValues(editing.client) : quickCreate ? { ...emptyClientForm, name: quickCreate.initialName } : emptyClientForm,
  )
  useReportDirty(form.isDirty, quickCreate?.onDirtyChange)
  const { toast } = useToast()
  const [step, setStep] = useState(0)
  const cepAutofill = useCepAutofill({ values: form.values, setValue: form.setValue })
  const [submitting, setSubmitting] = useState(false)

  const bind = (field: ClientFormField, format?: (value: string) => string) => ({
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

  const stepClasses = (index: number) => cn(index !== step && "max-[1279px]:hidden")

  const goToStep = (index: number) => {
    flushSync(() => setStep(index))
    focusElement(`${sectionIds[index]}-title`)
  }

  const handleContinue = () => {
    const invalidField = form.validateFields(steps[step].fields)
    if (invalidField) focusElement(fieldId(invalidField))
    else goToStep(step + 1)
  }

  const focusField = (field: ClientFormField) => {
    flushSync(() => setStep(steps.findIndex((item) => item.fields.some((stepField) => stepField === field))))
    focusElement(fieldId(field))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // no cadastro rápido o formulário fica num portal dentro de outro formulário, e o submit propagaria pela árvore do React
    event.stopPropagation()
    if (submitting) return

    if (step < lastStep && !window.matchMedia(WIDE_LAYOUT_QUERY).matches) {
      handleContinue()
      return
    }

    const invalidField = form.validateFields(allFields)
    if (invalidField) {
      focusField(invalidField)
      return
    }

    let save: () => Promise<Client>
    if (editing) {
      const payload = toUpdateClientPayload(editing.client, form.values)
      if (Object.keys(payload).length === 0) {
        toast({ variant: "info", title: "Nenhuma alteração", description: "Os dados do cliente não foram alterados." })
        editing.onCancel()
        return
      }
      save = () => updateClient(editing.client.id, payload)
    } else {
      const payload = toCreateClientPayload(form.values)
      if (!payload) {
        form.setFieldErrors({ document: "Digite um CPF com 11 dígitos ou um CNPJ com 14 dígitos." })
        focusField("document")
        return
      }
      save = () => createClient(payload)
    }

    setSubmitting(true)
    let result: { client: Client } | { error: ApiError }
    try {
      result = { client: await save() }
    } catch (error) {
      result = { error: toApiError(error) }
    }

    if ("client" in result) {
      const client = result.client
      flushSync(() => {
        setSubmitting(false)
        if (!editing) form.reset()
      })
      if (editing) {
        editing.onSave(client)
        toast({
          variant: "success",
          title: "Cliente atualizado!",
          description: <>As alterações em <strong className="font-semibold">{client.name}</strong> foram salvas.</>,
        })
        return
      }
      toast({
        variant: "success",
        title: "Cliente cadastrado!",
        description: <>O cliente <strong className="font-semibold">{client.name}</strong> foi criado com sucesso!</>,
      })
      if (quickCreate) quickCreate.onCreated(client)
      else navigate("/clientes", { state: { highlightId: client.id } satisfies RecordHighlightState })
      return
    }

    const { error } = result
    const fieldErrors = fieldErrorsFrom(error)
    flushSync(() => {
      setSubmitting(false)
      form.setFieldErrors(fieldErrors)
    })
    const firstInvalidField = allFields.find((field) => field in fieldErrors)
    if (firstInvalidField) focusField(firstInvalidField)
    const clientName = editing ? editing.client.name : form.values.name.trim()
    toast({
      variant: "error",
      title: editing ? "Falha ao salvar" : "Falha no cadastro",
      description: (
        <>
          Não foi possível {editing ? "salvar" : "criar"} o cliente <strong className="font-medium">{clientName}</strong>.
          <br />
          {error instanceof ConflictError ? DUPLICATED_CLIENT_MESSAGE : error.message}
        </>
      ),
    })
  }

  return (
    <form
      aria-busy={submitting}
      aria-labelledby={editing ? "edit-client-title" : quickCreate ? "quick-client-title" : "new-client-title"}
      className={inDialog ? formDialogClasses : "mx-auto flex w-full max-w-[1035px] min-w-0 flex-col gap-6 rounded-2xl border-[0.8px] border-neutral-blue bg-white p-4 shadow-[0_3px_10px_rgb(0_0_0_/_5%)] min-[768px]:rounded-[20px] min-[768px]:p-6 min-[1280px]:min-h-[22rem] min-[1280px]:flex-1 min-[1280px]:gap-[clamp(1rem,3.4dvh,2.25rem)] [@media(min-width:1280px)_and_(max-height:999px)]:gap-4 [@media(min-width:1280px)_and_(max-height:999px)]:p-5"}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <StepProgress className="min-[1280px]:hidden" current={step} label="Progresso do cadastro" steps={stepLabels} />

      <fieldset className={cn("m-0 flex min-w-0 flex-col border-0 p-0 min-[1280px]:min-h-0 min-[1280px]:flex-1", inDialog && formDialogFieldsetClasses)} disabled={submitting}>
        <legend className="sr-only">Dados do cliente</legend>

        <div className={cn("@container/fields flex min-w-0 flex-col gap-6 min-[768px]:rounded-2xl min-[768px]:border-[0.8px] min-[768px]:border-light-gray-badge min-[768px]:p-6 min-[1280px]:min-h-0 min-[1280px]:flex-1 min-[1280px]:overflow-y-auto [@media(min-width:1280px)_and_(max-height:999px)]:gap-5 [@media(min-width:1280px)_and_(max-height:999px)]:p-5", formScrollbarClasses, inDialog && formDialogScrollClasses)}>
          <FormSection className={cn(stepClasses(0), compactSectionClasses)} id={sectionIds[0]} title="Identificação do cliente">
            <div className="grid gap-x-6 gap-y-4 @min-[560px]/fields:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <TextField {...bind("name")} label="Nome" placeholder="Digite o nome do cliente" required />
              <TextField {...bind("document", formatCpfCnpj)} inputMode="numeric" label="CPF/CNPJ" maxLength={18} placeholder="000.000.000-00" required />
            </div>
          </FormSection>

          <FormSection className={cn(stepClasses(1), compactSectionClasses)} id={sectionIds[1]} title="Contato">
            <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2 @min-[760px]/fields:grid-cols-3">
              <TextField {...bind("primaryPhone", formatPhone)} inputMode="tel" label="Telefone 1" maxLength={15} placeholder="(00) 00000-0000" required type="tel" />
              <TextField {...bind("secondaryPhone", formatPhone)} inputMode="tel" label="Telefone 2 (opcional)" maxLength={15} placeholder="(00) 00000-0000" type="tel" />
              <TextField
                {...bind("email")}
                autoCapitalize="none"
                className="@min-[480px]/fields:col-span-2 @min-[760px]/fields:col-span-1"
                inputMode="email"
                label="E-mail"
                placeholder="email@exemplo.com"
                required
                spellCheck={false}
                type="email"
              />
            </div>
          </FormSection>

          <FormSection className={cn(stepClasses(2), compactSectionClasses)} id={sectionIds[2]} title="Endereço">
            <div className="grid gap-x-6 gap-y-4 [@media(min-width:1280px)_and_(max-height:999px)]:gap-y-3 @min-[480px]/fields:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[760px]/fields:grid-cols-[minmax(120px,147px)_minmax(0,1fr)_minmax(96px,118px)_minmax(0,1fr)]">
              <CepField {...bind("cep", formatCep)} inputMode="numeric" label="CEP" maxLength={9} placeholder="00000-000" lookup={cepAutofill} required />
              <TextField {...bind("street")} label="Rua" placeholder="Digite a rua" required />
              <TextField {...bind("number")} label="Número" placeholder="Ex.: 100" required />
              <TextField {...bind("complement")} label="Complemento (opcional)" placeholder="Digite o complemento" />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(80px,88px)] gap-x-3 gap-y-4 [@media(min-width:1280px)_and_(max-height:999px)]:gap-y-3 @min-[480px]/fields:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(76px,88px)] @min-[480px]/fields:gap-x-6">
              <TextField {...bind("district")} className="col-span-2 @min-[480px]/fields:col-span-1" label="Bairro" placeholder="Digite o bairro" required />
              <TextField {...bind("city")} label="Cidade" placeholder="Digite a cidade" required />
              <SelectField
                error={form.visibleError("state")}
                id={fieldId("state")}
                label="Estado"
                name="state"
                onBlur={() => form.blur("state")}
                onValueChange={(state) => form.setValue("state", state)}
                options={stateOptions}
                placeholder="UF"
                required
                value={form.values.state}
              />
            </div>
          </FormSection>

          <FormSection className={cn(stepClasses(2), compactSectionClasses, "min-[1280px]:flex-1")} id="client-additional" title="Informações adicionais">
            <TextareaField
              {...bind("notes")}
              className="min-[1280px]:flex-1"
              controlClassName="min-[1280px]:flex-1 min-[1280px]:basis-0[@media(min-width:1280px)_and_(max-height:999px)]:min-h-16"
              label="Observações (opcional)"
              placeholder="Digite observações sobre o cliente..."
              rows={4}
            />
          </FormSection>
        </div>
      </fieldset>

      <div className="flex items-center justify-between gap-3">
        {onCancel ? (
          <button className={cn(secondaryActionClasses, step > 0 && "max-[1279px]:hidden")} disabled={submitting} onClick={onCancel} type="button">
            Cancelar
          </button>
        ) : (
          <Link className={cn(secondaryActionClasses, step > 0 && "max-[1279px]:hidden")} to="/clientes">
            <ArrowLeft aria-hidden="true" size={18} />
            Voltar
          </Link>
        )}
        {step > 0 && (
          <button className={cn(secondaryActionClasses, "min-[1280px]:hidden")} onClick={() => goToStep(step - 1)} type="button">
            <ArrowLeft aria-hidden="true" size={18} />
            Voltar
          </button>
        )}

        {step < lastStep && (
          <button className={cn(primaryActionClasses, "min-[1280px]:hidden")} onClick={handleContinue} type="button">
            Continuar
            <ArrowRight aria-hidden="true" size={18} />
          </button>
        )}
        <button className={cn(primaryActionClasses, step < lastStep && "max-[1279px]:hidden")} disabled={submitting} type="submit">
          {submitting ? "Salvando…" : editing ? "Salvar alterações" : "Criar"}
        </button>
      </div>
    </form>
  )
}
