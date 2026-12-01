import { ArrowLeft, LoaderCircle, Plus } from "lucide-react"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { Link, useNavigate } from "react-router"
import { useDiscardGuard } from "../../hooks/useDiscardGuard"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, NotFoundError, RequestCanceledError, RuleViolationError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { getStockItem, listAllStockItems } from "../../services/stock-items-api"
import { createStockMovement, listMovementTypes, type CreateStockMovementPayload } from "../../services/stock-movements-api"
import { listSuppliers } from "../../services/suppliers-api"
import type { MovementKind, MovementType, StockItem, StockItemKind } from "../../types/stock"
import type { Supplier } from "../../types/supplier"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { formatCurrency } from "../../utils/format-currency"
import { toIsoDate, todayIsoDate } from "../../utils/iso-date"
import { adjustmentDifference, balanceAfterExit, formatShortUnits, formatUnits, reasonsFor, stockItemLabels } from "../../utils/stock"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { EditRecordDialog } from "../EditRecordDialog"
import { primaryActionClasses, quickCreateButtonClasses, secondaryActionClasses } from "../ui/form-actions"
import { DateField, FormSection, SegmentedField, SelectField, TextareaField, TextField } from "../ui/form-field"
import { formCardClasses, formFieldsPanelClasses, formScrollbarClasses } from "../ui/form-layout"
import { MoneyField } from "../ui/money-field"
import { MovementKindCards } from "./MovementKindCards"
import { StockItemForm } from "./StockItemForm"
import {
  emptyMovementForm,
  movementApiFields,
  movementFormSchemaFor,
  movementInstant,
  type MovementFormField,
  type MovementFormValues,
} from "./stock-movement-form-schema"

const itemKindOptions = [
  { value: "part", label: "Peça", tone: "neutral" },
  { value: "product", label: "Produto", tone: "neutral" },
] as const satisfies readonly { value: StockItemKind, label: string, tone: "neutral" }[]

const fieldOrder: MovementFormField[] = ["itemId", "quantity", "costCents", "supplierId", "date", "reasonId", "notes"]

const quantityLabels: Record<MovementKind, string> = {
  entry: "Quantidade",
  exit: "Quantidade de saída",
  adjustment: "Quantidade contada",
}

const reasonLabels: Record<MovementKind, string> = {
  entry: "Motivo da entrada",
  exit: "Motivo da saída",
  adjustment: "Motivo do ajuste",
}

const fieldId = (field: MovementFormField) => `movement-${field}`

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function compareText(a: string, b: string) {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true })
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "")
}

function itemOptionLabel(item: StockItem) {
  const code = item.code ? `${item.code} · ` : ""
  return `${code}${item.name} (${formatShortUnits(item.currentStock)})${item.active ? "" : " · inativo"}`
}

type LoadState<T> = { status: "loading" } | { status: "error" } | { status: "ready", data: T }

function BalancePanel({ rows }: { rows: { label: string, value: string, tone?: "danger" | "success" }[] }) {
  return (
    <dl aria-live="polite" className="m-0 grid min-h-14 grid-cols-2 gap-3 self-end rounded-[10px] bg-light-gray-primary px-4 py-3">
      {rows.map((row) => (
        <div className="min-w-0" key={row.label}>
          <dt className="text-xs font-medium text-dark-gray-badge">{row.label}</dt>
          <dd className={cn("m-0 mt-0.5 text-base font-semibold tabular-nums text-soft-black", row.tone === "danger" && "text-danger-primary", row.tone === "success" && "text-green-check-badge")}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function StockMovementForm({ initialItemKind }: { initialItemKind: StockItemKind }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [types, setTypes] = useState<LoadState<MovementType[]>>({ status: "loading" })
  const [itemsByKind, setItemsByKind] = useState<Partial<Record<StockItemKind, LoadState<StockItem[]>>>>({})
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [quickCreateDirty, setQuickCreateDirty] = useState(false)
  const { guard, dialogProps: discardDialogProps } = useDiscardGuard(quickCreateDirty)

  const initialValues = useMemo(() => emptyMovementForm(initialItemKind), [initialItemKind])
  const [values, setLocalValues] = useState(initialValues)
  const { movementKind, itemKind } = values

  const itemsState = itemsByKind[itemKind] ?? { status: "loading" }
  const items = itemsState.status === "ready" ? itemsState.data : []
  const selectedItem = items.find((item) => item.id === values.itemId) ?? null
  const counted = values.quantity === "" ? null : Number(values.quantity)
  const difference = selectedItem && movementKind === "adjustment" ? adjustmentDifference(selectedItem.currentStock, counted) : null
  const adjustmentDirection = difference === null || difference === 0 ? undefined : difference > 0 ? "in" : "out"
  const reasons = useMemo(() => {
    const allTypes = types.status === "ready" ? types.data : []
    if (movementKind !== "adjustment") return reasonsFor(allTypes, movementKind)
    return adjustmentDirection ? reasonsFor(allTypes, "adjustment", adjustmentDirection) : []
  }, [types, movementKind, adjustmentDirection])
  const autoReason = movementKind === "adjustment" && reasons.length === 1

  // sem useMemo manual: o React Compiler memoiza o schema a partir dessas mesmas dependências
  const schema = movementFormSchemaFor({
    movementKind,
    currentStock: selectedItem?.currentStock ?? null,
    itemActive: selectedItem?.active ?? true,
    minDate: selectedItem ? toIsoDate(new Date(selectedItem.createdAt)) : null,
    reasonIds: reasons.map((reason) => reason.id),
    autoReason,
  })
  const form = useZodForm(schema, initialValues, values)

  // os valores ficam aqui para o schema poder depender deles; o formulário recebe cada alteração
  const setValue = <Field extends MovementFormField>(field: Field, value: MovementFormValues[Field]) => {
    setLocalValues((current) => ({ ...current, [field]: value }))
    form.setValue(field, value)
  }

  useEffect(() => {
    const controller = new AbortController()
    listMovementTypes(controller.signal).then(
      (data) => setTypes({ status: "ready", data }),
      (error: unknown) => {
        if (!(toApiError(error) instanceof RequestCanceledError)) setTypes({ status: "error" })
      },
    )
    listSuppliers({ ativo: true }, controller.signal)
      .then((data) => setSuppliers([...data].sort((a, b) => compareText(a.tradeName, b.tradeName))))
      .catch(() => {
        // fornecedor é opcional: sem a lista o campo fica vazio
      })
      .finally(() => setLoadingSuppliers(false))
    return () => controller.abort()
  }, [])

  const loadedKind = itemsByKind[itemKind]
  useEffect(() => {
    if (loadedKind && loadedKind.status !== "error") return
    const controller = new AbortController()
    listAllStockItems(itemKind, controller.signal).then(
      (data) => setItemsByKind((current) => ({ ...current, [itemKind]: { status: "ready", data } })),
      (error: unknown) => {
        if (!(toApiError(error) instanceof RequestCanceledError)) setItemsByKind((current) => ({ ...current, [itemKind]: { status: "error" } }))
      },
    )
    return () => controller.abort()
  }, [itemKind, loadedKind])

  const replaceItem = (updated: StockItem) => {
    setItemsByKind((current) => {
      const state = current[updated.kind]
      if (state?.status !== "ready") return current
      const exists = state.data.some((item) => item.id === updated.id)
      const data = exists ? state.data.map((item) => (item.id === updated.id ? updated : item)) : [...state.data, updated].sort((a, b) => compareText(a.name, b.name))
      return { ...current, [updated.kind]: { status: "ready", data } }
    })
  }

  const selectItem = (item: StockItem | null) => {
    setValue("itemId", item?.id ?? "")
    if (movementKind === "entry") {
      setValue("costCents", item?.costPrice === null || !item ? null : Math.round(item.costPrice * 100))
      setValue("updateCost", false)
      if (item?.supplier && suppliers.some((supplier) => supplier.id === item.supplier?.id)) setValue("supplierId", item.supplier.id)
    }
  }

  const changeMovementKind = (kind: MovementKind) => {
    if (kind === movementKind) return
    setValue("movementKind", kind)
    setValue("quantity", "")
    setValue("reasonId", "")
    setValue("updateCost", false)
    // entrada não aceita item inativo: a seleção é desfeita
    if (kind === "entry" && selectedItem && !selectedItem.active) setValue("itemId", "")
    if (kind === "entry" && selectedItem?.active) setValue("costCents", selectedItem.costPrice === null ? null : Math.round(selectedItem.costPrice * 100))
  }

  const changeItemKind = (kind: StockItemKind) => {
    if (kind === itemKind) return
    setValue("itemKind", kind)
    setValue("itemId", "")
    setValue("costCents", null)
    setValue("updateCost", false)
  }

  const visibleItems = movementKind === "entry" ? items.filter((item) => item.active) : items
  const itemOptions = visibleItems.map((item) => ({ value: item.id, label: itemOptionLabel(item) }))
  const supplierOptions = suppliers.map((supplier) => ({ value: supplier.id, label: supplier.tradeName }))
  const reasonOptions = reasons.map((reason) => ({ value: String(reason.id), label: reason.name }))
  const itemLabels = stockItemLabels[itemKind]
  const costChanged = selectedItem !== null && values.costCents !== null && selectedItem.costPrice !== null && values.costCents !== Math.round(selectedItem.costPrice * 100)
  const canUpdateCost = movementKind === "entry" && selectedItem !== null && values.costCents !== null && (selectedItem.costPrice === null || costChanged)

  const focusField = (field: MovementFormField) => focusElement(fieldId(field))

  const fieldErrorsFrom = (error: ApiError): Partial<Record<MovementFormField, string>> => {
    if (error instanceof ConflictError) return { quantity: error.message }
    if (error instanceof NotFoundError) return /fornecedor/i.test(error.message) ? { supplierId: error.message } : { itemId: error.message }
    if (error instanceof RuleViolationError) {
      if (/data/i.test(error.message)) return { date: error.message }
      if (/inativ/i.test(error.message)) return { itemId: error.message }
      return {}
    }
    if (error instanceof ValidationError) return mapApiFieldErrors(error.fields, movementApiFields, "A API não aceitou este valor. Revise o campo.")
    return {}
  }

  const refreshItem = async (item: StockItem) => {
    try {
      const fresh = await getStockItem(item.kind, item.id)
      replaceItem(fresh)
      return fresh
    } catch {
      return item
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const invalidField = form.validateFields(fieldOrder)
    if (invalidField || !selectedItem) {
      focusField(invalidField ?? "itemId")
      return
    }

    setSubmitting(true)

    // o ajuste é calculado sobre o saldo exibido; se ele mudou desde que o item foi carregado, a contagem precisa ser revista
    if (movementKind === "adjustment") {
      const fresh = await refreshItem(selectedItem)
      if (fresh.currentStock !== selectedItem.currentStock) {
        flushSync(() => {
          setSubmitting(false)
          form.setFieldErrors({ quantity: `O saldo no sistema mudou para ${formatUnits(fresh.currentStock)}. Revise a contagem.` })
        })
        focusField("quantity")
        return
      }
    }

    const quantity = Number(values.quantity)
    const typeId = autoReason ? reasons[0].id : Number(values.reasonId)
    const isEntryLike = movementKind === "entry"
    const payload: CreateStockMovementPayload = {
      tipoMovimentacaoId: typeId,
      ...(itemKind === "part" ? { pecaId: selectedItem.id } : { produtoId: selectedItem.id }),
      quantidade: movementKind === "adjustment" ? Math.abs(quantity - selectedItem.currentStock) : quantity,
      ...(isEntryLike && values.costCents !== null ? { custoUnitario: values.costCents / 100 } : {}),
      ...(isEntryLike && canUpdateCost && values.updateCost ? { atualizarPrecoCusto: true } : {}),
      ...(isEntryLike && values.supplierId ? { fornecedorId: values.supplierId } : {}),
      obs: values.notes.trim() || null,
      dtMovimentacao: movementInstant(values.date),
    }

    let result: { id: string } | { error: ApiError }
    try {
      const movement = await createStockMovement(payload)
      result = { id: movement.id }
    } catch (error) {
      result = { error: toApiError(error) }
    }

    if ("id" in result) {
      flushSync(() => setSubmitting(false))
      toast({
        variant: "success",
        title: "Movimentação registrada!",
        description: <>O estoque de <strong className="font-semibold">{selectedItem.name}</strong> foi atualizado.</>,
      })
      navigate("/estoque/movimentacoes", { state: { highlightId: result.id } satisfies RecordHighlightState })
      return
    }

    const { error } = result
    if (error instanceof ConflictError) void refreshItem(selectedItem)
    const fieldErrors = fieldErrorsFrom(error)
    flushSync(() => {
      setSubmitting(false)
      form.setFieldErrors(fieldErrors)
    })
    const firstInvalid = fieldOrder.find((field) => field in fieldErrors)
    if (firstInvalid) {
      focusField(firstInvalid)
      return
    }
    toast({ variant: "error", title: "Falha ao registrar", description: error.message })
  }

  const closeQuickCreate = () => {
    setQuickCreateOpen(false)
    setQuickCreateDirty(false)
  }

  const handleItemCreated = (item: StockItem) => {
    replaceItem(item)
    closeQuickCreate()
    selectItem(item)
  }

  const exitPreview = selectedItem && movementKind === "exit" ? balanceAfterExit(selectedItem.currentStock, counted) : null
  const dateMin = selectedItem ? toIsoDate(new Date(selectedItem.createdAt)) : undefined

  return (
    <>
      <form aria-busy={submitting} aria-labelledby="new-movement-title" className={cn(formCardClasses, "min-[1280px]:min-h-[34rem]")} noValidate onSubmit={(event) => void handleSubmit(event)}>
        <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0 min-[1280px]:min-h-0 min-[1280px]:flex-1" disabled={submitting}>
          <legend className="sr-only">Dados da movimentação</legend>
          <div className={cn(formFieldsPanelClasses, formScrollbarClasses, "gap-6 min-[1280px]:min-h-0 min-[1280px]:flex-1 min-[1280px]:overflow-y-auto min-[1280px]:overscroll-contain")}>
            <FormSection className="[@media(min-width:1280px)_and_(max-height:999px)]:gap-3" id="movement-data" title="Dados da movimentação">
              <MovementKindCards id="movement-movementKind" onValueChange={changeMovementKind} value={movementKind} />

              {types.status === "error" && (
                <p className="m-0 text-[13px] text-danger-primary" role="alert">Não foi possível carregar os motivos de movimentação. Recarregue a página para tentar novamente.</p>
              )}

              <div className="grid gap-x-6 gap-y-4 @min-[640px]/fields:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
                <SegmentedField id="movement-itemKind" label="Tipo de item" name="itemKind" onValueChange={changeItemKind} options={itemKindOptions} value={itemKind} />
                <SelectField
                  action={movementKind === "entry" && (
                    <button
                      aria-label={`Cadastrar nov${itemLabels.article} ${itemLabels.singular}`}
                      className={quickCreateButtonClasses}
                      disabled={submitting || itemsState.status !== "ready"}
                      onClick={() => setQuickCreateOpen(true)}
                      title={`Cadastrar nov${itemLabels.article} ${itemLabels.singular}`}
                      type="button"
                    >
                      <Plus aria-hidden="true" size={18} strokeWidth={2} />
                    </button>
                  )}
                  error={form.visibleError("itemId") ?? (itemsState.status === "error" ? `Não foi possível carregar ${itemLabels.article}s ${itemLabels.plural}.` : undefined)}
                  id={fieldId("itemId")}
                  label="Item"
                  loading={itemsState.status === "loading"}
                  name="itemId"
                  onBlur={() => form.blur("itemId")}
                  onValueChange={(id) => selectItem(items.find((item) => item.id === id) ?? null)}
                  options={itemOptions}
                  placeholder={`Selecione ${itemLabels.article} ${itemLabels.singular}`}
                  required
                  searchPlaceholder="Buscar por nome ou código"
                  value={values.itemId}
                />
              </div>

              <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2">
                <TextField
                  autoComplete="off"
                  error={form.visibleError("quantity")}
                  id={fieldId("quantity")}
                  inputMode="numeric"
                  label={quantityLabels[movementKind]}
                  maxLength={6}
                  name="quantity"
                  onBlur={() => form.blur("quantity")}
                  onChange={(event) => setValue("quantity", digitsOnly(event.target.value))}
                  placeholder={movementKind === "adjustment" ? "Ex.: 12" : "Ex.: 5"}
                  required
                  value={values.quantity}
                />
                {movementKind === "entry" ? (
                  <MoneyField
                    error={form.visibleError("costCents")}
                    id={fieldId("costCents")}
                    label="Custo unitário"
                    name="costCents"
                    onBlur={() => form.blur("costCents")}
                    onValueChange={(cents) => setValue("costCents", cents)}
                    required
                    valueCents={values.costCents}
                  />
                ) : (
                  <DateField
                    error={form.visibleError("date")}
                    id={fieldId("date")}
                    label="Data da movimentação"
                    max={todayIsoDate()}
                    min={dateMin}
                    name="date"
                    onBlur={() => form.blur("date")}
                    onValueChange={(date) => setValue("date", date)}
                    required
                    value={values.date}
                  />
                )}
              </div>

              {canUpdateCost && (
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-soft-black has-disabled:cursor-not-allowed">
                  <input
                    checked={values.updateCost}
                    className="mt-0.5 size-4 flex-none cursor-pointer accent-regal-blue-primary"
                    onChange={(event) => setValue("updateCost", event.target.checked)}
                    type="checkbox"
                  />
                  <span>
                    Atualizar o custo unitário d{itemLabels.article} {itemLabels.singular} para este valor
                    {selectedItem.costPrice !== null && <span className="text-dark-gray-badge"> (atual: {formatCurrency(selectedItem.costPrice)})</span>}
                  </span>
                </label>
              )}

              {movementKind === "entry" && (
                <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2">
                  <SelectField
                    error={form.visibleError("supplierId")}
                    id={fieldId("supplierId")}
                    label="Fornecedor (opcional)"
                    loading={loadingSuppliers}
                    name="supplierId"
                    onBlur={() => form.blur("supplierId")}
                    onValueChange={(id) => setValue("supplierId", id === values.supplierId ? "" : id)}
                    options={supplierOptions}
                    placeholder="Selecione o fornecedor"
                    searchPlaceholder="Buscar fornecedor"
                    value={values.supplierId}
                  />
                  <DateField
                    error={form.visibleError("date")}
                    id={fieldId("date")}
                    label="Data da movimentação"
                    max={todayIsoDate()}
                    min={dateMin}
                    name="date"
                    onBlur={() => form.blur("date")}
                    onValueChange={(date) => setValue("date", date)}
                    required
                    value={values.date}
                  />
                </div>
              )}

              {movementKind !== "entry" && (
                <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-2">
                  {movementKind === "exit" ? (
                    <BalancePanel rows={[
                      { label: "Estoque disponível", value: selectedItem ? formatShortUnits(selectedItem.currentStock) : "–" },
                      { label: "Saldo após movimentação", value: exitPreview ? formatShortUnits(exitPreview.balance) : "–", tone: exitPreview?.exceeds ? "danger" : undefined },
                    ]}
                    />
                  ) : (
                    <BalancePanel rows={[
                      { label: "Quantidade atual no sistema", value: selectedItem ? formatShortUnits(selectedItem.currentStock) : "–" },
                      {
                        label: "Resultado do ajuste",
                        value: difference === null ? "–" : `${difference > 0 ? "+" : difference < 0 ? "−" : ""} ${formatShortUnits(Math.abs(difference))}`.trim(),
                        tone: difference === null || difference === 0 ? undefined : difference > 0 ? "success" : "danger",
                      },
                    ]}
                    />
                  )}
                  {autoReason ? (
                    <div className="flex min-w-0 flex-col gap-2">
                      <span className="text-sm leading-[18px] font-semibold text-soft-black" id="movement-reason-label">{reasonLabels.adjustment}</span>
                      <p aria-labelledby="movement-reason-label" className="m-0 flex min-h-11 items-center rounded-[8px] border-[0.8px] border-dashed border-light-gray-badge px-3 text-sm text-soft-black min-[768px]:min-h-[34px]">
                        {reasons[0].name}
                      </p>
                    </div>
                  ) : (
                    <SelectField
                      error={form.visibleError("reasonId")}
                      id={fieldId("reasonId")}
                      label={reasonLabels[movementKind]}
                      loading={types.status === "loading"}
                      name="reasonId"
                      onBlur={() => form.blur("reasonId")}
                      onValueChange={(id) => setValue("reasonId", id)}
                      options={reasonOptions}
                      placeholder={movementKind === "adjustment" && !adjustmentDirection ? "Informe a contagem primeiro" : "Selecione o motivo"}
                      required
                      value={values.reasonId}
                    />
                  )}
                </div>
              )}

              {movementKind === "entry" && (
                <SelectField
                  error={form.visibleError("reasonId")}
                  id={fieldId("reasonId")}
                  label={reasonLabels.entry}
                  loading={types.status === "loading"}
                  name="reasonId"
                  onBlur={() => form.blur("reasonId")}
                  onValueChange={(id) => setValue("reasonId", id)}
                  options={reasonOptions}
                  placeholder="Selecione o motivo"
                  required
                  value={values.reasonId}
                />
              )}

              <TextareaField
                error={form.visibleError("notes")}
                id={fieldId("notes")}
                label="Observações (opcional)"
                maxLength={500}
                name="notes"
                onBlur={() => form.blur("notes")}
                onChange={(event) => setValue("notes", event.target.value)}
                placeholder="Digite informações adicionais sobre a movimentação"
                rows={3}
                value={values.notes}
              />
            </FormSection>
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3">
          <Link className={secondaryActionClasses} to="/estoque/movimentacoes">
            <ArrowLeft aria-hidden="true" size={18} />
            Voltar
          </Link>
          <button aria-disabled={submitting || undefined} className={primaryActionClasses} type="submit">
            {submitting ? (
              <>
                <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
                Criando…
              </>
            ) : "Criar"}
          </button>
        </div>
      </form>

      <EditRecordDialog
        onClose={() => guard(closeQuickCreate)}
        open={quickCreateOpen}
        returnFocusTo={fieldId("itemId")}
        title={`Nov${itemLabels.article} ${itemLabels.singular}`}
        titleId={`quick-${itemKind}-title`}
      >
        {quickCreateOpen && (
          <StockItemForm
            kind={itemKind}
            quickCreate={{ onCreated: handleItemCreated, onCancel: () => guard(closeQuickCreate), onDirtyChange: setQuickCreateDirty }}
          />
        )}
      </EditRecordDialog>
      <DiscardChangesDialog {...discardDialogProps} />
    </>
  )
}
