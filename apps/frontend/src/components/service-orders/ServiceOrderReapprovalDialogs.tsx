import { useEffect, useState } from "react"
import { listPaymentMethods } from "../../services/products-api"
import { RequestCanceledError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import type { PaymentMethodItem } from "../../types/product"
import { formatCurrency } from "../../utils/format-currency"
import { ConfirmDialog } from "../ConfirmDialog"
import { SegmentedField, SelectField, TextareaField, TextField } from "../ui/form-field"

const MONEY = /^\d+(?:[.,]\d{1,2})?$/
const TEXT_MIN_LENGTH = 3
const TEXT_MAX_LENGTH = 1000

function parseMoney(value: string) {
  const normalized = value.trim()
  return MONEY.test(normalized) ? Number(normalized.replace(",", ".")) : null
}

function toMoneyInput(value: number) {
  return value.toFixed(2).replace(".", ",")
}

const round = (value: number) => Math.round(value * 100) / 100

interface BaseDialogProps {
  open: boolean
  pending: boolean
  onClose: () => void
}

// --- avaliação técnica ---

const viabilityOptions = [
  { value: "sim", label: "Viável sem os itens", tone: "success" },
  { value: "nao", label: "Itens indispensáveis", tone: "neutral" },
] as const

interface ViabilityDialogProps extends BaseDialogProps {
  onConfirm: (viable: boolean, justification: string) => Promise<boolean>
}

export function ServiceOrderViabilityDialog({ open, pending, onClose, onConfirm }: ViabilityDialogProps) {
  const [viable, setViable] = useState<"sim" | "nao" | "">("")
  const [justification, setJustification] = useState("")
  const [errors, setErrors] = useState<{ viable?: string, justification?: string }>({})

  const close = () => {
    setViable("")
    setJustification("")
    setErrors({})
    onClose()
  }

  const confirm = async () => {
    const trimmed = justification.trim()
    const next = {
      viable: viable ? undefined : "Informe se o serviço continua viável.",
      justification: trimmed.length >= TEXT_MIN_LENGTH ? undefined : "Justifique a avaliação técnica.",
    }
    setErrors(next)
    if (next.viable || next.justification) return
    if (await onConfirm(viable === "sim", trimmed)) close()
  }

  return (
    <ConfirmDialog
      confirmLabel="Registrar avaliação"
      description={(
        <div className="flex flex-col gap-4">
          <p className="m-0">Informe se o serviço aprovado anteriormente pode ser executado com segurança sem os itens recusados pelo cliente. Sem essa confirmação, a OS não pode continuar com a proposta anterior.</p>
          <SegmentedField
            disabled={pending}
            error={errors.viable}
            id="viability-choice"
            label="Avaliação"
            name="viability-choice"
            onValueChange={(value) => {
              setViable(value)
              setErrors((current) => ({ ...current, viable: undefined }))
            }}
            options={viabilityOptions}
            value={viable}
          />
          <TextareaField
            disabled={pending}
            error={errors.justification}
            id="viability-justification"
            label="Justificativa técnica"
            maxLength={TEXT_MAX_LENGTH}
            onChange={(event) => {
              setJustification(event.target.value)
              setErrors((current) => ({ ...current, justification: undefined }))
            }}
            placeholder="Descreva a avaliação"
            required
            value={justification}
          />
        </div>
      )}
      onCancel={close}
      onConfirm={() => void confirm()}
      open={open}
      pending={pending}
      pendingLabel="Registrando…"
      title="Avaliação técnica"
    />
  )
}

// --- manter a proposta anterior ---

interface KeepPreviousDialogProps extends BaseDialogProps {
  previousValue: number
  onConfirm: (note: string | undefined) => Promise<boolean>
}

export function ServiceOrderKeepPreviousDialog({ open, pending, previousValue, onClose, onConfirm }: KeepPreviousDialogProps) {
  const [note, setNote] = useState("")
  const close = () => {
    setNote("")
    onClose()
  }
  return (
    <ConfirmDialog
      confirmLabel="Continuar com a proposta anterior"
      description={(
        <div className="flex flex-col gap-4">
          <p className="m-0">
            Os itens recusados serão descartados sem cobrança e a OS retoma a etapa de onde saiu com o valor aprovado anteriormente de <strong>{formatCurrency(previousValue)}</strong>. A proposta recusada e os pagamentos ficam preservados no histórico.
          </p>
          <TextareaField
            disabled={pending}
            id="keep-previous-note"
            label="Observação (opcional)"
            maxLength={TEXT_MAX_LENGTH}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Registre a combinação feita com o cliente"
            value={note}
          />
        </div>
      )}
      onCancel={close}
      onConfirm={() => void onConfirm(note.trim() || undefined).then((done) => { if (done) close() })}
      open={open}
      pending={pending}
      pendingLabel="Registrando…"
      title="Continuar com a proposta anterior?"
    />
  )
}

// --- reembolso ---

function usePaymentMethods(enabled: boolean) {
  const [state, setState] = useState<{ methods: PaymentMethodItem[], loading: boolean, error: string | null }>({ methods: [], loading: true, error: null })
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    listPaymentMethods(controller.signal)
      .then((data) => setState({ methods: data.filter((item) => item.active), loading: false, error: null }))
      .catch((error: unknown) => {
        const apiError = toApiError(error)
        if (!(apiError instanceof RequestCanceledError)) setState({ methods: [], loading: false, error: apiError.message })
      })
    return () => controller.abort()
  }, [enabled])
  return state
}

export interface RefundSubmission {
  formaPagamentoId: number
  valor: number
  motivo: string
}

interface RefundDialogProps extends BaseDialogProps {
  // valor máximo aceito pela API: o crédito do cliente ou, num cancelamento após recusa, o total recebido
  limit: number
  suggested: number
  context: string
  onConfirm: (submission: RefundSubmission) => Promise<boolean>
}

export function ServiceOrderRefundDialog({ open, pending, limit, suggested, context, onClose, onConfirm }: RefundDialogProps) {
  const methods = usePaymentMethods(open)
  const [methodId, setMethodId] = useState("")
  const [amount, setAmount] = useState(() => toMoneyInput(suggested))
  const [reason, setReason] = useState("")
  const [errors, setErrors] = useState<{ method?: string, amount?: string, reason?: string }>({})

  const close = () => {
    setMethodId("")
    setReason("")
    setErrors({})
    onClose()
  }

  const confirm = async () => {
    const value = parseMoney(amount)
    const trimmed = reason.trim()
    const next = {
      method: methodId ? undefined : "Selecione a forma da devolução.",
      amount: value === null || value <= 0 ? "Informe o valor devolvido." : value > limit ? `O reembolso não pode passar de ${formatCurrency(limit)}.` : undefined,
      reason: trimmed.length >= TEXT_MIN_LENGTH ? undefined : "Informe o motivo do reembolso.",
    }
    setErrors(next)
    if (next.method || next.amount || next.reason || value === null) return
    if (await onConfirm({ formaPagamentoId: Number(methodId), valor: value, motivo: trimmed })) close()
  }

  return (
    <ConfirmDialog
      confirmLabel="Registrar reembolso"
      description={(
        <div className="flex flex-col gap-4">
          <p className="m-0">{context} O reembolso é registrado à parte e os pagamentos originais não são alterados. Limite: <strong>{formatCurrency(limit)}</strong>.</p>
          <SelectField
            disabled={pending || methods.loading}
            error={errors.method || methods.error || undefined}
            id="refund-method"
            label="Forma da devolução"
            loading={methods.loading}
            onValueChange={(value) => {
              setMethodId(value)
              setErrors((current) => ({ ...current, method: undefined }))
            }}
            options={methods.methods.map((item) => ({ value: String(item.id), label: item.name }))}
            placeholder="Selecione"
            value={methodId}
          />
          <TextField
            disabled={pending}
            error={errors.amount}
            id="refund-amount"
            inputMode="decimal"
            label="Valor devolvido (R$)"
            onChange={(event) => {
              setAmount(event.target.value)
              setErrors((current) => ({ ...current, amount: undefined }))
            }}
            placeholder="0,00"
            value={amount}
          />
          <TextareaField
            disabled={pending}
            error={errors.reason}
            id="refund-reason"
            label="Motivo"
            maxLength={TEXT_MAX_LENGTH}
            onChange={(event) => {
              setReason(event.target.value)
              setErrors((current) => ({ ...current, reason: undefined }))
            }}
            placeholder="Descreva o motivo da devolução"
            required
            value={reason}
          />
        </div>
      )}
      onCancel={close}
      onConfirm={() => void confirm()}
      open={open}
      pending={pending}
      pendingLabel="Registrando…"
      title="Registrar reembolso ao cliente"
    />
  )
}

// --- cancelamento com apuração ---

export interface CancelSettlementSubmission {
  reason: string
  retained: number
  justification: string
}

interface CancelSettlementDialogProps extends BaseDialogProps {
  code: string
  received: number
  refunded: number
  onRequestRefund: (excess: number) => void
  onConfirm: (submission: CancelSettlementSubmission) => Promise<boolean>
}

// Cancelamento em duas fases: o Admin apura o valor devido (serviços executados e materiais utilizados); o excedente
// recebido precisa ser devolvido por um reembolso antes de concluir. A API refaz as mesmas validações.
export function ServiceOrderCancelSettlementDialog({ open, pending, code, received, refunded, onClose, onRequestRefund, onConfirm }: CancelSettlementDialogProps) {
  const [reason, setReason] = useState("")
  const [retained, setRetained] = useState("")
  const [justification, setJustification] = useState("")
  const [errors, setErrors] = useState<{ reason?: string, retained?: string, justification?: string }>({})

  const retainedValue = parseMoney(retained)
  const excess = retainedValue !== null && retainedValue <= received ? round(received - retainedValue) : null

  const close = () => {
    setReason("")
    setRetained("")
    setJustification("")
    setErrors({})
    onClose()
  }

  const confirm = async () => {
    const next = {
      reason: reason.trim().length >= TEXT_MIN_LENGTH ? undefined : "Informe o motivo do cancelamento.",
      retained: retainedValue === null
        ? "Informe o valor devido pelo cliente (0,00 se nada for devido)."
        : retainedValue > received ? `O valor devido não pode passar do recebido (${formatCurrency(received)}).` : undefined,
      justification: justification.trim().length >= TEXT_MIN_LENGTH ? undefined : "Justifique o valor apurado.",
    }
    setErrors(next)
    if (next.reason || next.retained || next.justification || retainedValue === null) return
    if (excess !== null && excess > 0) return
    if (await onConfirm({ reason: reason.trim(), retained: retainedValue, justification: justification.trim() })) close()
  }

  return (
    <ConfirmDialog
      confirmLabel="Concluir cancelamento"
      description={(
        <div className="flex flex-col gap-4">
          <p className="m-0">
            A <strong>{code}</strong> já recebeu <strong>{formatCurrency(received)}</strong>{refunded > 0 && <> (já descontados {formatCurrency(refunded)} reembolsados)</>}. Apure o valor efetivamente devido pelo cliente; o excedente precisa ser reembolsado antes de concluir o cancelamento. Os pagamentos registrados não são alterados.
          </p>
          <TextareaField
            disabled={pending}
            error={errors.reason}
            id="cancel-settlement-reason"
            label="Motivo do cancelamento"
            maxLength={TEXT_MAX_LENGTH}
            onChange={(event) => {
              setReason(event.target.value)
              setErrors((current) => ({ ...current, reason: undefined }))
            }}
            placeholder="Descreva o motivo"
            required
            value={reason}
          />
          <TextField
            disabled={pending}
            error={errors.retained}
            id="cancel-settlement-retained"
            inputMode="decimal"
            label="Valor devido pelo cliente (R$)"
            onChange={(event) => {
              setRetained(event.target.value)
              setErrors((current) => ({ ...current, retained: undefined }))
            }}
            placeholder="0,00"
            value={retained}
          />
          <TextareaField
            disabled={pending}
            error={errors.justification}
            id="cancel-settlement-justification"
            label="Justificativa da apuração"
            maxLength={TEXT_MAX_LENGTH}
            onChange={(event) => {
              setJustification(event.target.value)
              setErrors((current) => ({ ...current, justification: undefined }))
            }}
            placeholder="Serviços executados e materiais utilizados"
            required
            value={justification}
          />
          {excess !== null && excess > 0 && (
            <div className="flex flex-col gap-2 rounded-xl bg-light-amber-badge p-3 text-[13px] leading-[18px]" role="status">
              <span>Há <strong>{formatCurrency(excess)}</strong> a devolver ao cliente. Registre o reembolso para concluir o cancelamento.</span>
              <button
                className="self-start cursor-pointer rounded-md text-[13px] font-semibold text-stratus-blue-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed"
                disabled={pending}
                onClick={() => onRequestRefund(excess)}
                type="button"
              >
                Registrar reembolso de {formatCurrency(excess)}
              </button>
            </div>
          )}
        </div>
      )}
      onCancel={close}
      onConfirm={() => void confirm()}
      open={open}
      pending={pending}
      pendingLabel="Cancelando…"
      title="Cancelar OS com pagamentos"
      tone="danger"
    />
  )
}
