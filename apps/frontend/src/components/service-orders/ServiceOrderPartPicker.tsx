import { Info } from "lucide-react"
import { useId, useState } from "react"
import { useActiveParts } from "../../hooks/useActiveParts"
import { cn } from "../../lib/utils"
import type { PartOption } from "../../types/part"
import { formatCurrency } from "../../utils/format-currency"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { SegmentedField, SelectField, TextareaField, TextField } from "../ui/form-field"
import { QuantityStepper } from "../ui/quantity-stepper"
import type { NewPartItem } from "./service-order-item-changes"

const MONEY = /^\d+(?:[.,]\d{1,2})?$/
const JUSTIFICATION_MIN_LENGTH = 3
const JUSTIFICATION_MAX_LENGTH = 1000
const MAX_QUANTITY = 1000

const chargeOptions = [
  { value: "sim", label: "Cobrar", tone: "success" },
  { value: "nao", label: "Não cobrar", tone: "neutral" },
] as const

const approvalOptions = [
  { value: "nao", label: "Não exigir", tone: "neutral" },
  { value: "sim", label: "Exigir aprovação", tone: "success" },
] as const

function parseMoney(value: string) {
  const normalized = value.trim()
  return MONEY.test(normalized) ? Number(normalized.replace(",", ".")) : null
}

function toMoneyInput(value: number) {
  return value.toFixed(2).replace(".", ",")
}

interface PartErrors {
  price?: string
  justification?: string
}

interface ServiceOrderPartPickerProps {
  enabled: boolean
  disabled: boolean
  // peças que já estão na OS (ou na lista de inclusão) e não podem ser repetidas
  usedPartIds: ReadonlySet<string>
  // proposta já enviada ao cliente: toda peça cobrada incluída depois exige justificativa
  justifyCharges?: boolean
  // escopo já aprovado pelo cliente: uma peça sem cobrança pode ser marcada para aguardar nova aprovação
  scopeLocked?: boolean
  onAdd: (part: NewPartItem) => void
}

// Inclusão de peça com a decisão de cobrança: peça com preço cadastrado mostra o valor e permite não cobrar; sem preço
// cadastrado, a cobrança exige o valor. Valor informado manualmente exige justificativa (a API valida a mesma regra).
export function ServiceOrderPartPicker({ enabled, disabled, usedPartIds, justifyCharges = false, scopeLocked = false, onAdd }: ServiceOrderPartPickerProps) {
  const id = useId()
  const catalog = useActiveParts(enabled)
  const [selected, setSelected] = useState<PartOption | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [charge, setCharge] = useState<"sim" | "nao">("sim")
  const [approval, setApproval] = useState<"sim" | "nao">("nao")
  const [price, setPrice] = useState("")
  const [justification, setJustification] = useState("")
  const [errors, setErrors] = useState<PartErrors>({})
  const [duplicate, setDuplicate] = useState("")

  const options = catalog.parts
    .filter((part) => !usedPartIds.has(part.id))
    .map((part) => ({
      value: part.id,
      label: [part.code, part.name].filter(Boolean).join(" · ")
        + (part.salePrice === null ? " — sem preço cadastrado" : ` — ${formatCurrency(part.salePrice)}`),
    }))

  const reset = () => {
    setSelected(null)
    setQuantity(1)
    setCharge("sim")
    setApproval("nao")
    setPrice("")
    setJustification("")
    setErrors({})
  }

  const select = (part: PartOption) => {
    setDuplicate("")
    if (usedPartIds.has(part.id)) {
      setDuplicate(`A peça “${part.name}” já está na OS. Remova a linha atual para alterar a quantidade.`)
      return
    }
    setSelected(part)
    setQuantity(1)
    // peça com preço de venda zerado não tem o que cobrar: começa sem cobrança
    setCharge(part.salePrice === 0 ? "nao" : "sim")
    setApproval("nao")
    setPrice(part.salePrice !== null ? toMoneyInput(part.salePrice) : "")
    setJustification("")
    setErrors({})
  }

  const parsedPrice = parseMoney(price)
  const charged = charge === "sim"
  const manualPrice = selected !== null && charged && (selected.salePrice === null || parsedPrice !== selected.salePrice)
  const requiresApproval = scopeLocked && !charged && approval === "sim"
  const requiresJustification = charged ? manualPrice || justifyCharges : requiresApproval

  const confirm = () => {
    if (!selected) return
    const next: PartErrors = {}
    if (charged && (parsedPrice === null || parsedPrice <= 0)) next.price = "Informe o valor cobrado pela peça (ex.: 150,00)."
    const trimmed = justification.trim()
    if (requiresJustification && trimmed.length < JUSTIFICATION_MIN_LENGTH) {
      next.justification = manualPrice
        ? "Justifique o valor informado para a peça."
        : charged ? "Justifique a cobrança da peça incluída." : "Justifique por que a peça precisa da aprovação do cliente."
    }
    setErrors(next)
    const firstInvalid = next.price ? `${id}-price` : next.justification ? `${id}-justification` : null
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }
    const unitPrice = charged ? parsedPrice ?? 0 : 0
    const sentJustification = requiresJustification ? trimmed : null
    onAdd({
      key: `part-${selected.id}`,
      partId: selected.id,
      name: selected.name,
      quantity,
      charged,
      unitPrice,
      justification: sentJustification,
      requiresApproval,
      payload: {
        pecaId: selected.id,
        quantidade: quantity,
        cobrar: charged,
        ...(manualPrice ? { valorUnitario: unitPrice } : {}),
        ...(sentJustification ? { justificativa: sentJustification } : {}),
        ...(requiresApproval ? { exigeAprovacao: true } : {}),
      },
    })
    reset()
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SelectField
        disabled={disabled || catalog.loading}
        error={duplicate || catalog.error || undefined}
        id={`${id}-part`}
        label="Peça"
        loading={catalog.loading}
        onValueChange={(value) => {
          const part = catalog.parts.find((item) => item.id === value)
          if (part) select(part)
        }}
        options={options}
        placeholder="Adicionar peça"
        searchPlaceholder="Buscar peça"
        value={selected?.id ?? ""}
      />
      {selected && (
        <div className="@container/part flex min-w-0 flex-col gap-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b-[0.5px] border-gray-secondary pb-3">
            <span className="flex min-w-0 flex-[1_1_12rem] flex-col gap-0.5">
              <span className="text-sm leading-5 font-semibold text-soft-black [overflow-wrap:anywhere]">{selected.name}</span>
              <span className="text-xs leading-4 text-dark-gray-badge">
                {selected.salePrice === null ? "Sem preço de venda cadastrado" : `Preço cadastrado ${formatCurrency(selected.salePrice)}`}
              </span>
            </span>
            <span className="ml-auto flex flex-none items-center gap-3">
              <span aria-hidden="true" className="text-[13px] leading-[18px] font-semibold text-soft-black">Quantidade</span>
              <QuantityStepper disabled={disabled} itemName={selected.name} max={MAX_QUANTITY} onChange={setQuantity} value={quantity} />
            </span>
          </div>

          <fieldset className="m-0 flex min-w-0 flex-col gap-4 rounded-xl border-[0.8px] border-light-gray-badge p-4">
            <legend className="sr-only">Cobrança da peça</legend>
            <div className="grid min-w-0 gap-4 @[480px]/part:grid-cols-2">
              <SegmentedField
                disabled={disabled}
                id={`${id}-charge`}
                label="Cobrança"
                name={`${id}-charge`}
                onValueChange={(value) => {
                  setCharge(value)
                  setErrors({})
                }}
                options={chargeOptions}
                value={charge}
              />
              {charged && (
                <TextField
                  disabled={disabled}
                  error={errors.price}
                  id={`${id}-price`}
                  inputMode="decimal"
                  label="Valor unitário (R$)"
                  onChange={(event) => {
                    setPrice(event.target.value)
                    setErrors((current) => ({ ...current, price: undefined }))
                  }}
                  placeholder="0,00"
                  value={price}
                />
              )}
            </div>
            {charged && parsedPrice !== null && parsedPrice > 0 && (
              <dl className="m-0 flex min-w-0 items-baseline justify-between gap-4 rounded-lg bg-light-gray-primary px-3 py-2">
                <dt className="text-[13px] leading-[18px] text-soft-black">Acréscimo no valor da OS</dt>
                <dd className="m-0 text-sm font-semibold whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(parsedPrice * quantity)}</dd>
              </dl>
            )}
            {!charged && (
              <p className="m-0 flex items-start gap-2.5 rounded-lg bg-light-navy-blue-badge px-3 py-2.5 text-[13px] leading-[18px] text-soft-black" role="note">
                <Info aria-hidden="true" className="mt-px size-4 flex-none text-stratus-blue-primary" strokeWidth={2} />
                <span className="min-w-0">
                  <strong className="font-semibold">Peça sem custo para o cliente.</strong> Ela é registrada na OS e o valor total não muda.
                </span>
              </p>
            )}
            {!charged && scopeLocked && (
              <SegmentedField
                disabled={disabled}
                hint={requiresApproval
                  ? "A peça entra como alteração pendente e a nova proposta precisa ser enviada ao cliente."
                  : "Exija a aprovação quando a peça muda o serviço autorizado, mesmo sem custo."}
                id={`${id}-approval`}
                label="Nova aprovação do cliente"
                name={`${id}-approval`}
                onValueChange={(value) => {
                  setApproval(value)
                  setErrors((current) => ({ ...current, justification: undefined }))
                }}
                options={approvalOptions}
                value={approval}
              />
            )}
            {requiresJustification && (
              <TextareaField
                controlClassName="min-h-20"
                disabled={disabled}
                error={errors.justification}
                id={`${id}-justification`}
                label={manualPrice ? "Justificativa do valor cobrado" : charged ? "Justificativa da cobrança" : "Justificativa da alteração"}
                maxLength={JUSTIFICATION_MAX_LENGTH}
                onChange={(event) => {
                  setJustification(event.target.value)
                  setErrors((current) => ({ ...current, justification: undefined }))
                }}
                placeholder={selected.salePrice === null
                  ? "Explique como o valor foi definido"
                  : manualPrice
                    ? "Explique por que o valor difere do preço cadastrado"
                    : charged ? "Explique por que a peça foi incluída após o envio da proposta" : "Explique ao cliente por que a peça foi incluída"}
                required
                value={justification}
              />
            )}
          </fieldset>

          <div className="flex flex-wrap justify-end gap-3">
            <button className={secondaryActionClasses} disabled={disabled} onClick={reset} type="button">Descartar</button>
            <button className={cn(primaryActionClasses, "max-[479px]:flex-1")} disabled={disabled} onClick={confirm} type="button">Incluir peça</button>
          </div>
        </div>
      )}
    </div>
  )
}
