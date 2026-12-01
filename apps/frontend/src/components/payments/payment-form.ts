import type { PaymentLineInput } from "../../types/payment"
import type { PaymentMethodItem } from "../../types/product"
import { formatCurrency } from "../../utils/format-currency"
import { fromCents, toCents } from "../../utils/money"

export const MAX_PAYMENT_LINES = 10
// Limite do sistema, independente do máximo configurado na forma de pagamento (a API aceita até 48).
export const MAX_INSTALLMENTS = 12

export function installmentLimit(method: PaymentMethodItem | undefined) {
  return method?.allowsInstallments ? Math.min(method.maxInstallments, MAX_INSTALLMENTS) : 1
}

// Mantém só dígitos e limita ao máximo de parcelas da forma; vazio é permitido durante a digitação.
export function sanitizeInstallments(value: string, limit: number) {
  const digits = value.replace(/\D/g, "").slice(0, 2)
  if (!digits) return ""
  return String(Math.min(Number(digits), limit))
}

// Valores monetários do formulário ficam em centavos inteiros (null = campo vazio).
export interface PaymentLineState {
  key: string
  methodId: string
  amountCents: number | null
  installments: string
  receivedCents: number | null
}

export interface PaymentFormState {
  amountCents: number | null
  lines: PaymentLineState[]
}

export interface PaymentLineErrors {
  method?: string
  amount?: string
  installments?: string
  received?: string
}

export interface PaymentFormErrors {
  amount?: string
  lines: Record<string, PaymentLineErrors>
  allocation?: string
}

let lineSequence = 0

export function newLine(partial: Partial<Omit<PaymentLineState, "key">> = {}): PaymentLineState {
  lineSequence += 1
  return { key: `line-${lineSequence}`, methodId: "", amountCents: null, installments: "1", receivedCents: null, ...partial }
}

export function initialPaymentForm(defaultAmount: number | null, initialLines?: readonly PaymentLineInput[]): PaymentFormState {
  if (initialLines && initialLines.length > 0) {
    return {
      amountCents: toCents(initialLines.reduce((total, line) => total + line.valor, 0)),
      lines: initialLines.map((line) => newLine({
        methodId: String(line.formaPagamentoId),
        amountCents: toCents(line.valor),
        installments: String(line.parcelas),
        receivedCents: line.valorRecebido !== undefined ? toCents(line.valorRecebido) : null,
      })),
    }
  }
  return { amountCents: defaultAmount !== null && defaultAmount > 0 ? toCents(defaultAmount) : null, lines: [newLine()] }
}

// Com uma única forma, ela recebe o valor inteiro do pagamento; com várias, cada uma informa a sua parte.
export function lineAmountCents(form: PaymentFormState, line: PaymentLineState) {
  return form.lines.length === 1 ? form.amountCents : line.amountCents
}

export function allocatedCents(form: PaymentFormState) {
  return form.lines.reduce((total, line) => total + (lineAmountCents(form, line) ?? 0), 0)
}

export function changeCents(form: PaymentFormState, line: PaymentLineState) {
  const amount = lineAmountCents(form, line)
  if (amount === null || line.receivedCents === null) return 0
  return Math.max(line.receivedCents - amount, 0)
}

export function parseInstallments(value: string) {
  const parsed = Number(value)
  return Number.isInteger(parsed) ? parsed : null
}

interface ValidationContext {
  form: PaymentFormState
  methods: readonly PaymentMethodItem[]
  maxCents: number
}

// Espelha as regras da API para orientar o preenchimento; a API revalida tudo ao gravar.
export function validatePaymentForm({ form, methods, maxCents }: ValidationContext): { errors: PaymentFormErrors, lines: PaymentLineInput[] | null, labels: string[] } {
  const errors: PaymentFormErrors = { lines: {} }
  const lines: PaymentLineInput[] = []
  const labels: string[] = []

  if (form.amountCents === null || form.amountCents <= 0) errors.amount = "Informe um valor maior que zero."
  else if (form.amountCents > maxCents) errors.amount = `O valor não pode ser maior que o saldo a pagar (${formatCurrency(fromCents(maxCents))}).`

  for (const line of form.lines) {
    const lineErrors: PaymentLineErrors = {}
    const method = methods.find((item) => String(item.id) === line.methodId)
    const amount = lineAmountCents(form, line)
    const installments = method?.allowsInstallments ? parseInstallments(line.installments) : 1
    const maxInstallments = installmentLimit(method)

    if (!method) lineErrors.method = "Selecione a forma de pagamento."
    if (form.lines.length > 1 && (amount === null || amount <= 0)) lineErrors.amount = "Informe o valor desta forma."
    if (method?.allowsInstallments && (installments === null || installments < 1 || installments > maxInstallments)) {
      lineErrors.installments = `Informe de 1 a ${maxInstallments} parcelas.`
    }
    if (method?.requiresChange && line.receivedCents !== null && amount !== null && line.receivedCents < amount) {
      lineErrors.received = `O valor recebido não pode ser menor que ${formatCurrency(fromCents(amount))}.`
    }

    if (Object.keys(lineErrors).length > 0) errors.lines[line.key] = lineErrors
    else if (method && amount !== null && installments !== null) {
      labels.push(installments > 1 ? `${method.name} · ${installments}x` : method.name)
      lines.push({
        formaPagamentoId: method.id,
        valor: fromCents(amount),
        parcelas: installments,
        ...(method.requiresChange && line.receivedCents !== null && line.receivedCents > amount ? { valorRecebido: fromCents(line.receivedCents) } : {}),
      })
    }
  }

  const mismatch = allocationMismatch(form)
  if (mismatch) errors.allocation = mismatch

  const valid = !errors.amount && !errors.allocation && Object.keys(errors.lines).length === 0
  return { errors, lines: valid ? lines : null, labels }
}

export function allocationMismatch(form: PaymentFormState) {
  if (form.lines.length < 2 || form.amountCents === null) return undefined
  const difference = form.amountCents - allocatedCents(form)
  const value = formatCurrency(fromCents(Math.abs(difference)))
  if (difference > 0) return `Faltam ${value} para completar o valor do pagamento. Acrescente esse valor a uma das formas ou reduza o valor do pagamento.`
  if (difference < 0) return `As formas de pagamento somam ${value} a mais que o valor do pagamento. Reduza ${value} em uma das formas para igualar ao valor do pagamento.`
  return undefined
}

// Erros de formas incluídas depois da última tentativa de envio só aparecem na próxima tentativa.
export function errorsForLines(errors: PaymentFormErrors, keys: ReadonlySet<string>): PaymentFormErrors {
  return { ...errors, lines: Object.fromEntries(Object.entries(errors.lines).filter(([key]) => keys.has(key))) }
}

export function newIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return `pag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}
