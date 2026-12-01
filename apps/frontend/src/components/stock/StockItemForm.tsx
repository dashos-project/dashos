import { ArrowLeft, ArrowRight, Cpu, LoaderCircle, Package, Plus } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { Link, useNavigate } from "react-router"
import { useReportDirty } from "../../hooks/useDiscardGuard"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, NotFoundError, RequestCanceledError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { createStockItem, getNextStockCode, updateStockItem } from "../../services/stock-items-api"
import { listSuppliers } from "../../services/suppliers-api"
import type { StockItem, StockItemKind } from "../../types/stock"
import type { Supplier } from "../../types/supplier"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { capitalize, formatPercent, formatUnits, profitMargin, stockItemLabels } from "../../utils/stock"
import { EditRecordDialog } from "../EditRecordDialog"
import { NewSupplierForm } from "../suppliers/NewSupplierForm"
import { primaryActionClasses, quickCreateButtonClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection, SelectField, SuggestedTextField, TextareaField, TextField } from "../ui/form-field"
import { formCardClasses, formDialogClasses, formDialogFieldsetClasses, formDialogScrollClasses, formFieldsPanelClasses, formScrollbarClasses } from "../ui/form-layout"
import { MoneyField } from "../ui/money-field"
import { StepProgress } from "../ui/step-progress"
import {
  emptyStockItemForm,
  stockItemApiFields,
  stockItemFormSchemaFor,
  toCreateStockItemPayload,
  toStockItemFormValues,
  toUpdateStockItemPayload,
  type StockItemFormField,
} from "./stock-item-form-schema"

type TextFieldName = "code" | "name" | "brand" | "model" | "category" | "initialStock" | "minimumStock"
type TextareaFieldName = "description" | "location"

const compactSectionClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-3"

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function compareText(a: string, b: string) {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true })
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "")
}

interface StockItemFormProps {
  kind: StockItemKind
  editing?: {
    item: StockItem
    onSave: (item: StockItem) => void
    onCancel: () => void
  }
  // cadastro a partir de uma movimentação de entrada: a quantidade vem do próprio lançamento, sem saldo inicial
  quickCreate?: {
    onCreated: (item: StockItem) => void
    onCancel: () => void
    onDirtyChange?: (dirty: boolean) => void
  }
}

export function StockItemForm({ kind, editing, quickCreate }: StockItemFormProps) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const labels = stockItemLabels[kind]
  const inDialog = Boolean(editing || quickCreate)
  const editingItem = editing?.item
  const allowsInitialStock = !editing && !quickCreate
  const idPrefix = `${kind}-${editing ? "edit" : quickCreate ? "quick" : "new"}`
  const fieldId = (field: StockItemFormField) => `${idPrefix}-${field}`
  const titleId = editing ? `edit-${kind}-title` : quickCreate ? `quick-${kind}-title` : `new-${kind}-title`

  const steps = useMemo(() => [
    {
      label: `Identificação d${labels.article} ${labels.singular}`,
      sectionId: `${idPrefix}-identification`,
      fields: (kind === "part" ? ["code", "name", "brand", "model", "description"] : ["code", "name", "category", "description"]) satisfies StockItemFormField[],
    },
    {
      label: "Informações de estoque",
      sectionId: `${idPrefix}-stock`,
      fields: ["supplierId", "costCents", "saleCents", "initialStock", "minimumStock", "location"] satisfies StockItemFormField[],
    },
  ], [idPrefix, kind, labels])
  const lastStep = steps.length - 1
  const allFields = steps.flatMap((step) => step.fields)

  const [suggestedCode, setSuggestedCode] = useState<string>()
  const codeEditedRef = useRef(false)
  const schema = useMemo(() => stockItemFormSchemaFor(kind, editingItem?.code), [kind, editingItem?.code])
  const initialValues = useMemo(() => (editingItem ? toStockItemFormValues(editingItem) : emptyStockItemForm), [editingItem])
  const form = useZodForm(schema, initialValues)
  const { setValue: setFormValue } = form
  useReportDirty(form.isDirty, quickCreate?.onDirtyChange)

  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(true)
  const [quickSupplierName, setQuickSupplierName] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    listSuppliers({ ativo: true }, controller.signal)
      .then((data) => setSuppliers([...data].sort((a, b) => compareText(a.tradeName, b.tradeName))))
      .catch((error: unknown) => {
        const apiError = toApiError(error)
        if (!(apiError instanceof RequestCanceledError)) toast({ variant: "error", title: "Falha ao carregar fornecedores", description: apiError.message })
      })
      .finally(() => setLoadingSuppliers(false))
    return () => controller.abort()
  }, [toast])

  useEffect(() => {
    if (editingItem) return
    const controller = new AbortController()
    getNextStockCode(kind, controller.signal)
      .then((code) => {
        setSuggestedCode(code)
        if (!codeEditedRef.current) setFormValue("code", code)
      })
      .catch(() => {
        // sem sugestão o usuário informa o código (interno ou de barras)
      })
    return () => controller.abort()
  }, [editingItem, kind, setFormValue])

  const supplierOptions = suppliers.map((supplier) => ({ value: supplier.id, label: supplier.tradeName }))
  // fornecedor atual desativado continua visível na edição
  if (editingItem?.supplier && !supplierOptions.some((option) => option.value === editingItem.supplier?.id)) {
    supplierOptions.push({ value: editingItem.supplier.id, label: `${editingItem.supplier.name} (inativo)` })
  }

  const margin = profitMargin(
    form.values.costCents === null ? null : form.values.costCents / 100,
    form.values.saleCents === null ? null : form.values.saleCents / 100,
  )

  const bind = (field: TextFieldName, format?: (value: string) => string) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    autoComplete: "off",
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLInputElement>) => form.setValue(field, format ? format(event.target.value) : event.target.value),
  })

  const bindTextarea = (field: TextareaFieldName) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLTextAreaElement>) => form.setValue(field, event.target.value),
  })

  const goToStep = (index: number) => {
    flushSync(() => setStep(index))
    focusElement(`${steps[index].sectionId}-title`)
  }

  const handleContinue = () => {
    const invalidField = form.validateFields(steps[step].fields)
    if (invalidField) focusElement(fieldId(invalidField))
    else goToStep(step + 1)
  }

  const focusField = (field: StockItemFormField) => {
    flushSync(() => setStep(Math.max(0, steps.findIndex((item) => item.fields.some((stepField) => stepField === field)))))
    focusElement(fieldId(field))
  }

  const fieldErrorsFrom = (error: ApiError): Partial<Record<StockItemFormField, string>> => {
    if (error instanceof ConflictError) return { code: `Já existe ${labels.article === "a" ? "uma" : "um"} ${labels.singular} com este código.` }
    if (error instanceof NotFoundError) return { supplierId: "Fornecedor não encontrado. Selecione outro." }
    if (error instanceof ValidationError) return mapApiFieldErrors(error.fields, stockItemApiFields, "A API não aceitou este valor. Revise o campo.")
    return {}
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // no cadastro rápido o formulário fica num portal dentro de outro formulário, e o submit propagaria pela árvore do React
    event.stopPropagation()
    if (submitting) return

    if (step < lastStep) {
      handleContinue()
      return
    }

    const invalidField = form.validateFields(allFields)
    if (invalidField) {
      focusField(invalidField)
      return
    }

    let save: () => Promise<StockItem>
    if (editing) {
      const payload = toUpdateStockItemPayload(kind, editing.item, form.values)
      if (!payload) {
        toast({ variant: "info", title: "Nenhuma alteração", description: `Os dados d${labels.article} ${labels.singular} não foram alterados.` })
        editing.onCancel()
        return
      }
      save = () => updateStockItem(kind, editing.item.id, payload)
    } else {
      const payload = toCreateStockItemPayload(kind, form.values, allowsInitialStock)
      save = () => createStockItem(kind, payload)
    }

    setSubmitting(true)
    let result: { item: StockItem } | { error: ApiError }
    try {
      result = { item: await save() }
    } catch (error) {
      result = { error: toApiError(error) }
    }

    if ("item" in result) {
      const saved = result.item
      flushSync(() => setSubmitting(false))
      if (editing) {
        toast({ variant: "success", title: `${capitalize(labels.singular)} atualizad${labels.article}!`, description: <>As alterações em <strong className="font-semibold">{saved.name}</strong> foram salvas.</> })
        editing.onSave(saved)
        return
      }
      toast({
        variant: "success",
        title: `${capitalize(labels.singular)} cadastrad${labels.article}!`,
        description: saved.currentStock > 0
          ? <><strong className="font-semibold">{saved.name}</strong> foi criad{labels.article} com {formatUnits(saved.currentStock)} em estoque.</>
          : <><strong className="font-semibold">{saved.name}</strong> foi criad{labels.article} com sucesso.</>,
      })
      if (quickCreate) quickCreate.onCreated(saved)
      else navigate(labels.path, { state: { highlightId: saved.id } satisfies RecordHighlightState })
      return
    }

    const { error } = result
    const fieldErrors = fieldErrorsFrom(error)
    flushSync(() => {
      setSubmitting(false)
      form.setFieldErrors(fieldErrors)
    })
    const firstInvalidField = allFields.find((field) => field in fieldErrors)
    if (firstInvalidField) {
      focusField(firstInvalidField)
      return
    }
    toast({ variant: "error", title: editing ? "Falha ao salvar" : "Falha no cadastro", description: error.message })
  }

  const closeQuickSupplier = () => setQuickSupplierName(null)
  const handleSupplierCreated = (supplier: Supplier) => {
    setSuppliers((current) => [...current, supplier].sort((a, b) => compareText(a.tradeName, b.tradeName)))
    form.setValue("supplierId", supplier.id)
    setQuickSupplierName(null)
  }

  const codeChip = form.values.code.trim() && (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md bg-light-gray-primary px-2.5 py-1 text-xs font-semibold text-stratus-blue-primary">
      {kind === "part" ? <Cpu aria-hidden="true" className="flex-none" size={14} /> : <Package aria-hidden="true" className="flex-none" size={14} />}
      <span className="truncate">{form.values.code.trim()}</span>
    </span>
  )

  const stepClasses = (index: number) => cn(index !== step && "hidden")
  const onCancel = editing?.onCancel ?? quickCreate?.onCancel

  return (
    <>
      <form
        aria-busy={submitting}
        aria-labelledby={titleId}
        className={inDialog ? formDialogClasses : cn(formCardClasses, "min-[1280px]:min-h-[34rem]")}
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
      >
        <StepProgress current={step} label="Progresso do cadastro" steps={steps.map((item) => item.label)} />

        <fieldset className={cn("m-0 flex min-w-0 flex-col border-0 p-0 min-[1280px]:min-h-0 min-[1280px]:flex-1", inDialog && formDialogFieldsetClasses)} disabled={submitting}>
          <legend className="sr-only">Dados d{labels.article} {labels.singular}</legend>

          <div className={cn(formFieldsPanelClasses, formScrollbarClasses, "gap-6 min-[1280px]:min-h-0 min-[1280px]:flex-1 min-[1280px]:overflow-y-auto min-[1280px]:overscroll-contain", inDialog && formDialogScrollClasses)}>
            <FormSection className={cn(stepClasses(0), compactSectionClasses)} id={steps[0].sectionId} title={steps[0].label} titleAction={codeChip}>
              <div className="grid gap-x-6 gap-y-4 @min-[560px]/fields:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                <SuggestedTextField
                  {...bind("code")}
                  autoCapitalize="characters"
                  label="Código"
                  maxLength={50}
                  onChange={(event) => {
                    codeEditedRef.current = true
                    form.setValue("code", event.target.value)
                  }}
                  onRestoreSuggestion={(suggestion) => form.setValue("code", suggestion)}
                  placeholder="Código interno ou código de barras"
                  required
                  spellCheck={false}
                  suggestion={editingItem ? undefined : suggestedCode}
                />
                <TextField {...bind("name")} label="Nome" maxLength={150} placeholder={kind === "part" ? "Ex.: Tela iPhone 11" : "Ex.: Película de vidro 3D"} required />
              </div>
              {kind === "part" ? (
                <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2">
                  <TextField {...bind("brand")} label="Marca (opcional)" maxLength={80} placeholder="Ex.: Samsung" />
                  <TextField {...bind("model")} label="Modelo/compatibilidade (opcional)" maxLength={80} placeholder="Digite o modelo compatível" />
                </div>
              ) : (
                <TextField {...bind("category")} label="Categoria" maxLength={100} placeholder="Ex.: Acessórios" required />
              )}
              <TextareaField {...bindTextarea("description")} label="Descrição (opcional)" maxLength={1000} placeholder={`Digite detalhes sobre ${labels.article} ${labels.singular}`} rows={4} />
            </FormSection>

            <FormSection className={cn(stepClasses(1), compactSectionClasses)} id={steps[1].sectionId} title={steps[1].label} titleAction={codeChip}>
              <SelectField
                action={!inDialog && (
                  <button
                    aria-label="Cadastrar novo fornecedor"
                    className={quickCreateButtonClasses}
                    disabled={submitting}
                    onClick={() => setQuickSupplierName("")}
                    title="Cadastrar novo fornecedor"
                    type="button"
                  >
                    <Plus aria-hidden="true" size={18} strokeWidth={2} />
                  </button>
                )}
                create={inDialog ? undefined : { noun: "fornecedor", onCreate: setQuickSupplierName }}
                error={form.visibleError("supplierId")}
                id={fieldId("supplierId")}
                label="Fornecedor (opcional)"
                loading={loadingSuppliers}
                name="supplierId"
                onBlur={() => form.blur("supplierId")}
                onValueChange={(supplierId) => form.setValue("supplierId", supplierId === form.values.supplierId ? "" : supplierId)}
                options={supplierOptions}
                placeholder="Selecione o fornecedor"
                searchPlaceholder="Buscar fornecedor"
                value={form.values.supplierId}
              />
              <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2">
                <MoneyField
                  error={form.visibleError("costCents")}
                  id={fieldId("costCents")}
                  label="Custo unitário"
                  name="costCents"
                  onBlur={() => form.blur("costCents")}
                  onValueChange={(cents) => form.setValue("costCents", cents)}
                  required
                  valueCents={form.values.costCents}
                />
                <MoneyField
                  error={form.visibleError("saleCents")}
                  id={fieldId("saleCents")}
                  label={kind === "product" ? "Preço de venda" : "Preço de venda (opcional)"}
                  name="saleCents"
                  onBlur={() => form.blur("saleCents")}
                  onValueChange={(cents) => form.setValue("saleCents", cents)}
                  required={kind === "product"}
                  valueCents={form.values.saleCents}
                />
              </div>
              <div aria-live="polite" className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[10px] bg-light-gray-primary px-4 py-3">
                <span className="text-sm font-medium text-soft-black">Margem calculada</span>
                {margin === null ? (
                  <span className="text-[13px] text-dark-gray-badge">Informe custo e preço de venda</span>
                ) : (
                  <span className={cn("text-xl font-semibold tabular-nums", margin < 0 ? "text-danger-primary" : "text-green-check-badge")}>{formatPercent(margin)}</span>
                )}
              </div>
              <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2">
                {allowsInitialStock ? (
                  <TextField {...bind("initialStock", digitsOnly)} inputMode="numeric" label="Quantidade inicial" maxLength={6} placeholder="Ex.: 8" />
                ) : editingItem ? (
                  <div className="flex min-w-0 flex-col gap-2">
                    <span className="text-sm leading-[18px] font-semibold text-soft-black">Quantidade em estoque</span>
                    <p className="m-0 flex min-h-11 items-center rounded-[8px] border-[0.8px] border-dashed border-light-gray-badge px-3 text-sm text-dark-gray-badge min-[768px]:min-h-[34px]">
                      {formatUnits(editingItem.currentStock)} · altere por uma movimentação
                    </p>
                  </div>
                ) : null}
                <TextField
                  {...bind("minimumStock", digitsOnly)}
                  className={cn(!allowsInitialStock && !editingItem && "@min-[480px]/fields:col-span-2")}
                  inputMode="numeric"
                  label="Estoque mínimo"
                  maxLength={6}
                  placeholder="Ex.: 5"
                  required
                />
              </div>
              <TextareaField {...bindTextarea("location")} controlClassName="min-h-16" label="Localização (opcional)" maxLength={80} placeholder="Ex.: Gaveta A3, prateleira 2" rows={2} />
            </FormSection>
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button className={secondaryActionClasses} disabled={submitting} key="previous" onClick={() => goToStep(step - 1)} type="button">
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </button>
          ) : onCancel ? (
            <button className={secondaryActionClasses} disabled={submitting} key="cancel" onClick={onCancel} type="button">Cancelar</button>
          ) : (
            <Link className={secondaryActionClasses} to={labels.path}>
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </Link>
          )}
          {step < lastStep ? (
            <button className={primaryActionClasses} key="continue" onClick={handleContinue} type="button">
              Continuar
              <ArrowRight aria-hidden="true" size={18} />
            </button>
          ) : (
            <button aria-disabled={submitting || undefined} className={primaryActionClasses} key="submit" type="submit">
              {submitting ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
                  {editing ? "Salvando…" : "Criando…"}
                </>
              ) : editing ? "Salvar alterações" : "Criar"}
            </button>
          )}
        </div>
      </form>

      {!inDialog && (
        <EditRecordDialog onClose={closeQuickSupplier} open={quickSupplierName !== null} returnFocusTo={fieldId("supplierId")} title="Novo fornecedor" titleId="quick-supplier-title">
          {quickSupplierName !== null && (
            <NewSupplierForm quickCreate={{ initialName: quickSupplierName, onCreated: handleSupplierCreated, onCancel: closeQuickSupplier }} />
          )}
        </EditRecordDialog>
      )}
    </>
  )
}
