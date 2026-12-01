import { ArrowLeft, LoaderCircle } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useCepAutofill } from "../../hooks/useCepAutofill"
import { useReportDirty } from "../../hooks/useDiscardGuard"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { createSupplier, updateSupplier } from "../../services/suppliers-api"
import type { Supplier } from "../../types/supplier"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { brazilianStates } from "../../utils/brazilian-states"
import { formatCep, formatCnpj, formatPhone } from "../../utils/br-formats"
import { CepField } from "../CepField"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection, SelectField, TextareaField, TextField } from "../ui/form-field"
import { formCardClasses, formDialogClasses, formDialogFieldsetClasses, formDialogScrollClasses, formFieldsPanelClasses, formScrollbarClasses } from "../ui/form-layout"
import { createSupplierFormSchema, emptySupplierForm, supplierApiFields, supplierFormSchema, toCreateSupplierPayload, toSupplierFormValues, toUpdateSupplierPayload, type SupplierFormField } from "./supplier-form-schema"

const fields = [
  "cnpj",
  "tradeName",
  "contactPerson",
  "phone",
  "email",
  "cep",
  "street",
  "number",
  "complement",
  "district",
  "city",
  "state",
  "notes",
] satisfies SupplierFormField[]

const stateOptions = brazilianStates.map((state) => ({ value: state.code, label: state.code }))

const compactSectionClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-3"

const fieldId = (field: SupplierFormField) => `supplier-${field}`
const DUPLICATED_CNPJ_MESSAGE = "Já existe um fornecedor cadastrado com este CNPJ."

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function fieldErrorsFrom(error: ApiError): Partial<Record<SupplierFormField, string>> {
  if (error instanceof ConflictError) return { cnpj: DUPLICATED_CNPJ_MESSAGE }
  if (error instanceof ValidationError) {
    return mapApiFieldErrors(error.fields, supplierApiFields, "A API não aceitou este valor. Revise o campo.")
  }
  return {}
}

interface NewSupplierFormProps {
  editing?: {
    supplier: Supplier
    onSave: (supplier: Supplier) => void
    onCancel: () => void
  }
  quickCreate?: {
    initialName: string
    onCreated: (supplier: Supplier) => void
    onCancel: () => void
    onDirtyChange?: (dirty: boolean) => void
  }
}

export function NewSupplierForm({ editing, quickCreate }: NewSupplierFormProps) {
  const navigate = useNavigate()
  const inDialog = Boolean(editing || quickCreate)
  const onCancel = editing?.onCancel ?? quickCreate?.onCancel
  const form = useZodForm(
    editing ? createSupplierFormSchema(editing.supplier.cnpj) : supplierFormSchema,
    editing ? toSupplierFormValues(editing.supplier) : quickCreate ? { ...emptySupplierForm, tradeName: quickCreate.initialName } : emptySupplierForm,
  )
  useReportDirty(form.isDirty, quickCreate?.onDirtyChange)
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const cepAutofill = useCepAutofill({ values: form.values, setValue: form.setValue })

  const bind = (field: SupplierFormField, format?: (value: string) => string) => ({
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

    let save: () => Promise<Supplier>
    if (editing) {
      const payload = toUpdateSupplierPayload(editing.supplier, form.values)
      if (Object.keys(payload).length === 0) {
        toast({ variant: "info", title: "Nenhuma alteração", description: "Os dados do fornecedor não foram alterados." })
        editing.onCancel()
        return
      }
      save = () => updateSupplier(editing.supplier.id, payload)
    } else {
      const payload = toCreateSupplierPayload(form.values)
      save = () => createSupplier(payload)
    }

    setSubmitting(true)
    let result: { supplier: Supplier } | { error: ApiError }
    try {
      result = { supplier: await save() }
    } catch (error) {
      result = { error: toApiError(error) }
    } finally {
      setSubmitting(false)
    }

    if ("supplier" in result) {
      if (editing) {
        editing.onSave(result.supplier)
        toast({
          variant: "success",
          title: "Fornecedor atualizado!",
          description: <>As alterações em <strong className="font-semibold">{result.supplier.tradeName}</strong> foram salvas.</>,
        })
        return
      }
      toast({
        variant: "success",
        title: "Fornecedor cadastrado!",
        description: <>O fornecedor <strong className="font-semibold">{result.supplier.tradeName}</strong> foi criado com sucesso.</>,
      })
      if (quickCreate) quickCreate.onCreated(result.supplier)
      else navigate("/fornecedores", { state: { highlightId: result.supplier.id } satisfies RecordHighlightState })
      return
    }

    const fieldErrors = fieldErrorsFrom(result.error)
    form.setFieldErrors(fieldErrors)
    const firstInvalidField = fields.find((field) => field in fieldErrors)
    if (firstInvalidField) focusElement(fieldId(firstInvalidField))

    const supplierName = editing ? editing.supplier.tradeName : form.values.tradeName.trim()
    toast({
      variant: "error",
      title: editing ? "Falha ao salvar" : "Falha no cadastro",
      description: (
        <>
          Não foi possível {editing ? "salvar" : "criar"} o fornecedor <strong className="font-medium">{supplierName}</strong>.
          <br />
          {result.error instanceof ConflictError ? DUPLICATED_CNPJ_MESSAGE : result.error.message}
        </>
      ),
    })
  }

  return (
    <form
      aria-labelledby={editing ? "edit-supplier-title" : quickCreate ? "quick-supplier-title" : "new-supplier-title"}
      aria-busy={submitting}
      className={inDialog ? formDialogClasses : cn(formCardClasses, "min-[1280px]:min-h-[22rem]")}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <fieldset className={cn("m-0 flex min-w-0 flex-col border-0 p-0 min-[1280px]:min-h-0", inDialog && formDialogFieldsetClasses)} disabled={submitting}>
        <legend className="sr-only">Dados do fornecedor</legend>

        <div className={cn(formFieldsPanelClasses, formScrollbarClasses, "gap-6 min-[1280px]:min-h-0 min-[1280px]:overflow-y-auto min-[1280px]:overscroll-contain [@media(min-width:1280px)_and_(max-height:999px)]:gap-5", inDialog && formDialogScrollClasses)}>
          <FormSection className={compactSectionClasses} id="supplier-identification" title="Identificação do fornecedor">
            <div className="grid gap-x-6 gap-y-4 @min-[560px]/fields:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
              <TextField {...bind("cnpj", formatCnpj)} inputMode="numeric" label="CNPJ" maxLength={18} placeholder="00.000.000/0000-00" required />
              <TextField {...bind("tradeName")} label="Nome fantasia" placeholder="Digite o nome fantasia" required />
            </div>
          </FormSection>

          <FormSection className={compactSectionClasses} id="supplier-contact" title="Contato">
            <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2 @min-[760px]/fields:grid-cols-[minmax(0,1.6fr)_minmax(0,0.7fr)_minmax(0,1fr)]">
              <TextField
                {...bind("contactPerson")}
                className="@min-[480px]/fields:col-span-2 @min-[760px]/fields:col-span-1"
                label="Responsável"
                placeholder="Digite o nome do contato responsável"
                required
              />
              <TextField {...bind("phone", formatPhone)} inputMode="tel" label="Telefone" maxLength={15} placeholder="(00) 00000-0000" required type="tel" />
              <TextField
                {...bind("email")}
                autoCapitalize="none"
                inputMode="email"
                label="E-mail (opcional)"
                maxLength={180}
                placeholder="email@exemplo.com"
                spellCheck={false}
                type="email"
              />
            </div>
          </FormSection>

          <FormSection className={compactSectionClasses} id="supplier-address" title="Endereço">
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

          <FormSection className={compactSectionClasses} id="supplier-additional" title="Informações adicionais">
            <TextareaField
              {...bind("notes")}
              label="Observações (opcional)"
              placeholder="Digite observações sobre o fornecedor..."
              rows={4}
            />
          </FormSection>
        </div>
      </fieldset>

      <div className="flex items-center justify-between gap-3">
        {onCancel ? (
          <button className={secondaryActionClasses} disabled={submitting} onClick={onCancel} type="button">Cancelar</button>
        ) : (
          <Link className={secondaryActionClasses} to="/fornecedores">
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
