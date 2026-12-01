import { CalendarDays, CircleAlert, LoaderCircle, Plus, Trash2 } from "lucide-react"
import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { useDiscardGuard } from "../../hooks/useDiscardGuard"
import { cn } from "../../lib/utils"
import { RequestCanceledError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { listPaymentMethods } from "../../services/products-api"
import type { PaymentLineInput, PaymentRecord, PaymentSubmission, PaymentSummary } from "../../types/payment"
import type { PaymentMethodItem } from "../../types/product"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { fromCents, splitInstallments, toCents } from "../../utils/money"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { SelectField, TextField } from "../ui/form-field"
import { FormModal, FormModalContent } from "../ui/form-modal"
import { MoneyField } from "../ui/money-field"
import {
  allocatedCents,
  allocationMismatch,
  changeCents,
  errorsForLines,
  initialPaymentForm,
  installmentLimit,
  lineAmountCents,
  MAX_PAYMENT_LINES,
  newIdempotencyKey,
  newLine,
  parseInstallments,
  sanitizeInstallments,
  validatePaymentForm,
  type PaymentFormErrors,
  type PaymentFormState,
  type PaymentLineState,
} from "./payment-form"

const cardTitleClasses = "m-0 text-sm leading-[18px] font-semibold text-soft-black"
const rowClasses = "flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-3 last:border-b-0"

function MoneyRow({ label, value, strong = false }: { label: ReactNode, value: number, strong?: boolean }) {
  return (
    <div className={rowClasses}>
      <dt className={cn("min-w-0 text-sm text-soft-black", strong && "font-semibold")}>{label}</dt>
      <dd className={cn("m-0 whitespace-nowrap text-stratus-blue-primary tabular-nums", strong ? "text-xl font-medium" : "text-sm font-medium")}>{formatCurrency(value)}</dd>
    </div>
  )
}

function ValuesCard({ summary, totalLabel }: { summary: PaymentSummary, totalLabel: string }) {
  return (
    <section aria-labelledby="payment-values-title" className="flex min-w-0 flex-col">
      <h3 className={cardTitleClasses} id="payment-values-title">Valores</h3>
      <dl className="m-0 mt-2 flex flex-col px-0 min-[480px]:px-4">
        <MoneyRow label={totalLabel} value={summary.total} />
        <MoneyRow label="Já pago" value={summary.paid} />
        <MoneyRow label="Saldo a pagar" strong value={summary.balance} />
      </dl>
    </section>
  )
}

function InstallmentsCard({ amountCents, installments, method }: { amountCents: number, installments: number, method?: string }) {
  const parts = splitInstallments(amountCents, installments)
  if (parts.length < 2) return null
  return (
    <section aria-label={`Resumo do parcelamento${method ? ` em ${method}` : ""}`} className="flex min-w-0 flex-col">
      <h4 className={cardTitleClasses}>Resumo do parcelamento{method ? ` · ${method}` : ""}</h4>
      <p className="m-0 mt-3 rounded-lg bg-light-gray-primary px-4 py-3 text-lg font-medium text-soft-black tabular-nums min-[768px]:text-xl">
        {parts.every((part) => part === parts[0])
          ? `${installments}x de ${formatCurrency(fromCents(parts[0]))}`
          : `1x de ${formatCurrency(fromCents(parts[0]))} + ${installments - 1}x de ${formatCurrency(fromCents(parts[1]))}`}
      </p>
      <dl className="m-0 mt-2 flex flex-col px-0 min-[480px]:px-4">
        {parts.map((part, index) => <MoneyRow key={index} label={`Parcela ${index + 1}`} value={fromCents(part)} />)}
        <MoneyRow label="Total" strong value={fromCents(amountCents)} />
      </dl>
    </section>
  )
}

export function PaymentHistory({ payments }: { payments: readonly PaymentRecord[] }) {
  if (payments.length === 0) return null
  return (
    <section aria-labelledby="payment-history-title" className="flex min-w-0 flex-col rounded-xl bg-light-gray-primary px-4 py-4">
      <h3 className={cardTitleClasses} id="payment-history-title">Pagamentos registrados</h3>
      <ul className="m-0 mt-2 flex list-none flex-col p-0 min-[480px]:px-4">
        {payments.map((payment) => (
          <li className={cn(rowClasses, !payment.valid && "opacity-60")} key={payment.id}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium text-soft-black [overflow-wrap:anywhere]">
                {payment.method}{payment.installments > 1 && ` · ${payment.installments}x`}
              </span>
              <span className="flex min-w-0 flex-wrap items-center gap-x-1 text-xs text-dark-gray-badge">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <CalendarDays aria-hidden="true" className="flex-none" size={14} />
                  <time dateTime={payment.date}>{formatTimestampDate(payment.date)}</time>
                </span>
                {payment.change > 0 && <span>· recebido {formatCurrency(payment.received)}, troco {formatCurrency(payment.change)}</span>}
                {!payment.valid && <span>· não contabilizado</span>}
              </span>
            </div>
            <span className="text-sm font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(payment.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Notice({ tone, children }: { tone: "warning" | "success", children: ReactNode }) {
  return (
    <p
      className={cn(
        "m-0 flex items-start gap-2 rounded-lg px-3 py-2 text-sm",
        tone === "warning" ? "bg-light-amber-badge text-amber-primary-badge" : "bg-light-green-check-badge text-green-check-badge",
      )}
      role="status"
    >
      {tone === "warning" && <CircleAlert aria-hidden="true" className="mt-0.5 size-4 flex-none" />}
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</span>
    </p>
  )
}

interface LineFieldsProps {
  form: PaymentFormState
  line: PaymentLineState
  index: number
  methods: readonly PaymentMethodItem[]
  methodsLoading: boolean
  methodsError: string | null
  errors: PaymentFormErrors
  disabled: boolean
  // com uma única forma, o campo do valor do pagamento abre a mesma grade, ao lado da forma
  amountField?: ReactNode
  onChange: (key: string, patch: Partial<PaymentLineState>) => void
  onReceivedBlur: (key: string) => void
  onRemove?: () => void
}

function LineFields({ form, line, index, methods, methodsLoading, methodsError, errors, disabled, amountField, onChange, onReceivedBlur, onRemove }: LineFieldsProps) {
  const single = form.lines.length === 1
  const method = methods.find((item) => String(item.id) === line.methodId)
  const lineErrors = errors.lines[line.key] ?? {}
  const usedByOthers = new Set(form.lines.filter((other) => other.key !== line.key).map((other) => other.methodId))
  const options = methods.filter((item) => !usedByOthers.has(String(item.id))).map((item) => ({ value: String(item.id), label: item.name }))
  const amount = lineAmountCents(form, line)
  const maxInstallments = installmentLimit(method)
  const installments = method?.allowsInstallments ? parseInstallments(line.installments) ?? 1 : 1
  const change = changeCents(form, line)
  const id = (field: string) => `payment-${line.key}-${field}`

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {!single && (
        <div className="flex min-w-0 items-center justify-between gap-3">
          <h4 className="m-0 text-sm leading-[18px] font-semibold text-stratus-blue-primary">Forma {index + 1}</h4>
          {onRemove && (
            <button
              aria-label={`Remover forma ${index + 1}`}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] px-2 text-sm font-medium text-danger-primary transition-colors hover:bg-light-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-primary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={disabled}
              onClick={onRemove}
              type="button"
            >
              <Trash2 aria-hidden="true" size={16} />
              Remover
            </button>
          )}
        </div>
      )}
      <div className="grid min-w-0 gap-5 min-[640px]:grid-cols-2">
        {single && amountField}
        <SelectField
          disabled={disabled || methodsLoading}
          error={lineErrors.method || (index === 0 ? methodsError ?? undefined : undefined)}
          id={id("method")}
          label="Forma de pagamento"
          loading={methodsLoading}
          onValueChange={(value) => {
            const next = methods.find((item) => String(item.id) === value)
            onChange(line.key, {
              methodId: value,
              installments: next?.allowsInstallments ? sanitizeInstallments(line.installments, installmentLimit(next)) || "1" : "1",
              receivedCents: next?.requiresChange ? line.receivedCents : null,
            })
          }}
          options={options}
          placeholder="Selecione a forma de pagamento"
          required
          value={line.methodId}
        />
        {!single && (
          <MoneyField
            disabled={disabled}
            error={lineErrors.amount}
            id={id("amount")}
            label="Valor nesta forma"
            onValueChange={(cents) => onChange(line.key, { amountCents: cents })}
            required
            valueCents={line.amountCents}
          />
        )}
        {method?.allowsInstallments && (
          <TextField
            disabled={disabled}
            error={lineErrors.installments}
            id={id("installments")}
            inputMode="numeric"
            label={`Parcelas (até ${maxInstallments}x)`}
            onChange={(event) => onChange(line.key, { installments: sanitizeInstallments(event.target.value, maxInstallments) })}
            placeholder="Ex.: 1"
            value={line.installments}
          />
        )}
        {method?.requiresChange && (
          <MoneyField
            disabled={disabled}
            error={lineErrors.received}
            id={id("received")}
            label="Valor recebido do cliente"
            onBlur={() => onReceivedBlur(line.key)}
            onValueChange={(cents) => onChange(line.key, { receivedCents: cents })}
            placeholder={amount !== null ? formatCurrency(fromCents(amount)) : "R$ 0,00"}
            valueCents={line.receivedCents}
          />
        )}
      </div>
      {method?.requiresChange && change > 0 && !lineErrors.received && (
        <Notice tone="success">
          <span className="flex flex-wrap justify-between gap-2">
            <span className="font-medium">Troco a devolver</span>
            <span className="font-bold tabular-nums">{formatCurrency(fromCents(change))}</span>
          </span>
        </Notice>
      )}
      {method?.allowsInstallments && amount !== null && amount > 0 && installments > 1 && (
        <InstallmentsCard amountCents={amount} installments={installments} method={single ? undefined : method.name} />
      )}
    </div>
  )
}

interface PaymentModalBaseProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  summary: PaymentSummary
  totalLabel?: string
  history?: readonly PaymentRecord[]
  pending: boolean
}

interface RegisterModeProps extends PaymentModalBaseProps {
  mode: "register"
  description: string
  amountLabel?: string
  // valor sugerido ao abrir; null deixa o campo vazio e sem a ação de restaurar (ex.: entrada na abertura da OS)
  defaultAmount?: number | null
  initialLines?: readonly PaymentLineInput[]
  submitLabel?: string
  pendingLabel?: string
  onSubmit: (submission: PaymentSubmission) => Promise<boolean>
}

interface ReviewModeProps extends PaymentModalBaseProps {
  mode: "review"
  description: string
  // ausente: revisão somente leitura (ex.: OS já conferida)
  onConfirm?: () => Promise<boolean>
}

export type PaymentModalProps = RegisterModeProps | ReviewModeProps

// Modal único de pagamento: registro (uma ou mais formas) e revisão/conferência de uma cobrança já quitada.
// Cada ponto de entrada fornece o resumo, o histórico e a ação; os pagamentos gravados não são editáveis aqui.
export function PaymentModal(props: PaymentModalProps) {
  return props.mode === "register" ? <RegisterPaymentModal {...props} /> : <ReviewPaymentModal {...props} />
}

function ReviewPaymentModal({ open, onOpenChange, summary, totalLabel = "Valor da OS", history = [], pending, description, onConfirm }: ReviewModeProps) {
  return (
    <FormModal onOpenChange={(next) => { if (!next && !pending) onOpenChange(false) }} open={open}>
      <FormModalContent
        className="min-[768px]:max-w-[760px]"
        closeDisabled={pending}
        description={description}
        footer={(
          <>
            <button className={secondaryActionClasses} disabled={pending} onClick={() => onOpenChange(false)} type="button">Fechar</button>
            {onConfirm && (
              <button
                aria-disabled={pending || undefined}
                className={primaryActionClasses}
                onClick={() => { if (!pending) void onConfirm().then((done) => { if (done) onOpenChange(false) }) }}
                type="button"
              >
                {pending && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />}
                {pending ? "Confirmando…" : "Confirmar pagamento"}
              </button>
            )}
          </>
        )}
        title="Revisão do pagamento"
      >
        <PaymentHistory payments={history} />
        <ValuesCard summary={summary} totalLabel={totalLabel} />
      </FormModalContent>
    </FormModal>
  )
}

function usePaymentMethods(open: boolean) {
  const [state, setState] = useState<{ items: PaymentMethodItem[], loading: boolean, error: string | null }>({ items: [], loading: true, error: null })

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    listPaymentMethods(controller.signal)
      .then((items) => setState({ items: items.filter((item) => item.active), loading: false, error: null }))
      .catch((error: unknown) => {
        const apiError = toApiError(error)
        if (!(apiError instanceof RequestCanceledError)) setState({ items: [], loading: false, error: apiError.message })
      })
    return () => controller.abort()
  }, [open])

  return state
}

function RegisterPaymentModal({
  open,
  onOpenChange,
  summary,
  totalLabel = "Valor da OS",
  history = [],
  pending,
  description,
  amountLabel = "Valor do pagamento",
  defaultAmount,
  initialLines,
  submitLabel = "Registrar pagamento",
  pendingLabel = "Registrando…",
  onSubmit,
}: RegisterModeProps) {
  const methods = usePaymentMethods(open)
  const suggestedAmount = defaultAmount === undefined ? summary.balance : defaultAmount
  const [initialForm] = useState(() => initialPaymentForm(suggestedAmount, initialLines))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<PaymentFormErrors>({ lines: {} })
  // formas presentes na última tentativa de envio; null enquanto o usuário não tentou registrar
  const [checkedLines, setCheckedLines] = useState<ReadonlySet<string> | null>(null)
  // formas cujo valor recebido já foi preenchido e deixado: a regra do troco passa a ser conferida a cada alteração
  const [receivedTouched, setReceivedTouched] = useState<ReadonlySet<string>>(() => new Set())
  const [idempotencyKey] = useState(newIdempotencyKey)
  const dirty = form !== initialForm
  const { guard, dialogProps } = useDiscardGuard(dirty)
  const requestClose = () => guard(() => onOpenChange(false))
  const maxCents = toCents(summary.balance)
  const restore = suggestedAmount !== null && suggestedAmount > 0
    ? { cents: Math.min(toCents(suggestedAmount), maxCents), label: "Restaurar saldo a pagar", restoredMessage: "Saldo a pagar restaurado." }
    : undefined

  // Validação local (sem requisições): após a tentativa de envio mostra todos os erros das formas conferidas; antes
  // dela, só o do valor recebido das formas em que o campo já foi deixado.
  const visibleErrors = (next: PaymentFormState, touched: ReadonlySet<string>): PaymentFormErrors => {
    const all = validatePaymentForm({ form: next, methods: methods.items, maxCents }).errors
    const visible = checkedLines ? errorsForLines(all, checkedLines) : { lines: {} }
    const lines = { ...visible.lines }
    for (const key of touched) {
      const received = all.lines[key]?.received
      if (received) lines[key] = { ...lines[key], received }
    }
    return { ...visible, lines }
  }

  const update = (next: PaymentFormState) => {
    setForm(next)
    if (checkedLines || receivedTouched.size > 0) setErrors(visibleErrors(next, receivedTouched))
  }

  const blurReceived = (key: string) => {
    const line = form.lines.find((item) => item.key === key)
    if (!line || line.receivedCents === null) return
    const touched = new Set(receivedTouched).add(key)
    setReceivedTouched(touched)
    setErrors(visibleErrors(form, touched))
  }

  // o pagamento pode ser reduzido, mas não passar do saldo a pagar
  const changeAmount = (cents: number | null) =>
    update({ ...form, amountCents: cents !== null && maxCents > 0 && cents > maxCents ? maxCents : cents })

  const changeLine = (key: string, patch: Partial<PaymentLineState>) =>
    update({ ...form, lines: form.lines.map((line) => (line.key === key ? { ...line, ...patch } : line)) })

  const addLine = () => {
    // a nova forma recebe o que ainda falta; a primeira mantém o valor que já cobria o pagamento inteiro
    const lines = form.lines.length === 1 ? [{ ...form.lines[0], amountCents: form.amountCents }] : form.lines
    const missing = (form.amountCents ?? 0) - allocatedCents({ ...form, lines })
    update({ ...form, lines: [...lines, newLine({ amountCents: missing > 0 ? missing : null })] })
  }

  const removeLine = (key: string) => update({ ...form, lines: form.lines.filter((line) => line.key !== key) })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    setCheckedLines(new Set(form.lines.map((line) => line.key)))
    const result = validatePaymentForm({ form, methods: methods.items, maxCents })
    setErrors(result.errors)
    if (result.lines && await onSubmit({ lines: result.lines, idempotencyKey, labels: result.labels })) onOpenChange(false)
  }

  const multiple = form.lines.length > 1
  const mismatch = allocationMismatch(form)
  const canAddLine = form.lines.length < Math.min(MAX_PAYMENT_LINES, Math.max(methods.items.length, 1))

  const amountField = (
    <MoneyField
      disabled={pending}
      error={errors.amount}
      id="payment-amount"
      label={amountLabel}
      onValueChange={changeAmount}
      required
      restore={restore}
      valueCents={form.amountCents}
    />
  )

  const addLineButton = canAddLine && (
    <button
      className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[8px] border-[0.8px] border-dashed border-regal-blue-primary px-4 text-sm font-semibold text-regal-blue-primary transition-colors hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60 min-[768px]:min-h-10"
      disabled={pending || methods.loading}
      onClick={addLine}
      type="button"
    >
      <Plus aria-hidden="true" size={16} />
      Adicionar outra forma de pagamento
    </button>
  )

  const lineFields = (line: PaymentLineState, index: number) => (
    <LineFields
      amountField={amountField}
      disabled={pending}
      errors={errors}
      form={form}
      index={index}
      key={line.key}
      line={line}
      methods={methods.items}
      methodsError={methods.error}
      methodsLoading={methods.loading}
      onChange={changeLine}
      onReceivedBlur={blurReceived}
      onRemove={multiple ? () => removeLine(line.key) : undefined}
    />
  )

  return (
    <>
      <FormModal onOpenChange={(next) => { if (!next && !pending) requestClose() }} open={open}>
        <FormModalContent
          className="min-[768px]:max-w-[760px]"
          closeDisabled={pending}
          description={description}
          footer={(
            <>
              <button className={secondaryActionClasses} disabled={pending} onClick={requestClose} type="button">Fechar</button>
              <button aria-disabled={pending || undefined} className={primaryActionClasses} form="payment-form" type="submit">
                {pending && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />}
                {pending ? pendingLabel : submitLabel}
              </button>
            </>
          )}
          title="Registro do pagamento"
        >
          <form className="flex min-w-0 flex-col gap-5" id="payment-form" noValidate onSubmit={(event) => void handleSubmit(event)}>
            {multiple ? (
              <>
                <div className="flex min-w-0 flex-col rounded-xl border-[0.8px] border-light-gray-badge p-4">
                  <div className="min-w-0 min-[640px]:max-w-[calc(50%-10px)]">{amountField}</div>
                </div>

                <section aria-labelledby="payment-methods-title" className="flex min-w-0 flex-col gap-5 rounded-xl border-[0.8px] border-light-gray-badge p-4">
                  <h3 className={cardTitleClasses} id="payment-methods-title">Formas de pagamento</h3>
                  <div className="flex min-w-0 flex-col divide-y-[0.8px] divide-light-gray-badge [&>*]:py-7 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
                    {form.lines.map(lineFields)}
                  </div>
                  {mismatch && <Notice tone="warning">{mismatch}</Notice>}
                  {addLineButton}
                </section>
              </>
            ) : (
              <>
                {form.lines.map(lineFields)}
                {addLineButton}
              </>
            )}
          </form>

          <ValuesCard summary={summary} totalLabel={totalLabel} />
          <PaymentHistory payments={history} />
        </FormModalContent>
      </FormModal>
      <DiscardChangesDialog {...dialogProps} />
    </>
  )
}
