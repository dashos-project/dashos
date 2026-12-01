import { RotateCcw, Trash2, TriangleAlert } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useActiveServices } from "../../hooks/useActiveServices"
import { cn } from "../../lib/utils"
import type { Service } from "../../types/service"
import type { ServiceOrderDetail, ServiceOrderItemSituation } from "../../types/service-order"
import { formatCurrency } from "../../utils/format-currency"
import { secondaryActionClasses } from "../ui/form-actions"
import { SelectField, TextField } from "../ui/form-field"
import { serviceOrderStageLabels } from "./service-order-stages"
import {
  approvalStageLabel,
  hasItemChanges,
  itemChangesImpact,
  reapprovalOutcome,
  type ChangeKind,
  type ItemChanges,
  type ItemChangesImpact,
  type NewPartItem,
} from "./service-order-item-changes"
import { ServiceOrderItemSituationBadge, ServiceOrderUnchargedBadge } from "./ServiceOrderBadges"
import { ServiceOrderPartPicker } from "./ServiceOrderPartPicker"

const MONEY = /^\d+(?:[.,]\d{1,2})?$/


interface ServiceOrderItemsEditorProps {
  open: boolean
  order: ServiceOrderDetail
  pending: boolean
  changes: ItemChanges
  onChange: (update: (current: ItemChanges) => ItemChanges) => void
  // um serviço sem preço base aguarda o valor: a edição ainda tem dados não incluídos na lista
  onDraftingChange: (drafting: boolean) => void
}

const without = <T,>(set: ReadonlySet<T>, value: T) => {
  const next = new Set(set)
  next.delete(value)
  return next
}

const toggle = <T,>(set: ReadonlySet<T>, value: T) => (set.has(value) ? without(set, value) : new Set(set).add(value))

interface RowProps {
  name: string
  amount: number
  situation: ServiceOrderItemSituation | "nova"
  removed: boolean
  restored: boolean
  uncharged?: boolean
  detail?: string | null
  disabled: boolean
  onRemove?: () => void
  onRestore?: () => void
}

function ItemRow({ name, amount, situation, removed, restored, uncharged, detail, disabled, onRemove, onRestore }: RowProps) {
  const pendingRemoval = situation === "remocao_pendente" && !restored
  return (
    <li className="flex min-w-0 flex-col gap-2 border-b-[0.5px] border-gray-secondary py-3 last:border-b-0 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between min-[480px]:gap-4">
      <span className="flex min-w-0 flex-col gap-1">
        <span className={cn("text-sm leading-5 text-soft-black [overflow-wrap:anywhere]", (removed || pendingRemoval) && "text-dark-gray-badge line-through")}>{name}</span>
        <span className="flex flex-wrap gap-1.5">
          {situation === "nova" && <span className="inline-flex items-center rounded-full border border-stratus-blue-primary px-2 py-0.5 text-[11px] leading-[14px] font-medium text-stratus-blue-primary">Nova</span>}
          {situation !== "nova" && !removed && !restored && <ServiceOrderItemSituationBadge situation={situation} />}
          {removed && <span className="text-[11px] leading-[14px] font-medium text-danger-primary">Será removido</span>}
          {restored && <span className="text-[11px] leading-[14px] font-medium text-green-check-badge">Remoção desfeita</span>}
          {uncharged && <ServiceOrderUnchargedBadge />}
        </span>
        {detail && <span className="text-xs leading-4 text-dark-gray-badge [overflow-wrap:anywhere]">{detail}</span>}
      </span>
      <span className="flex flex-none items-center justify-between gap-3 min-[480px]:justify-end">
        <span className="text-sm font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(amount)}</span>
        {onRestore && (
          <button
            aria-label={`${removed || restored ? "Manter remoção de" : "Desfazer remoção de"} ${name}`}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-stratus-blue-primary transition-colors hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-50 min-[768px]:h-7"
            disabled={disabled}
            onClick={onRestore}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={14} />
            {restored ? "Manter remoção" : "Desfazer remoção"}
          </button>
        )}
        {onRemove && (
          <button
            aria-label={removed ? `Manter ${name}` : `Remover ${name}`}
            className={cn(
              "inline-flex size-9 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-50 min-[768px]:size-7",
              removed ? "text-stratus-blue-primary hover:bg-light-gray-primary" : "text-danger-primary hover:bg-light-danger min-[768px]:bg-light-danger",
            )}
            disabled={disabled}
            onClick={onRemove}
            title={removed ? "Manter item" : "Remover item"}
            type="button"
          >
            {removed ? <RotateCcw aria-hidden="true" size={16} /> : <Trash2 aria-hidden="true" size={16} />}
          </button>
        )}
      </span>
    </li>
  )
}

const changeKindLabels = {
  added: "Inclusão",
  removed: "Remoção",
  restored: "Remoção desfeita",
  undone: "Inclusão desfeita",
} satisfies Record<ChangeKind, string>

function signedCurrency(value: number) {
  if (value === 0) return formatCurrency(0)
  return `${value > 0 ? "+" : "−"} ${formatCurrency(Math.abs(value))}`
}

export function ItemChangesImpactSummary({ order, impact }: { order: ServiceOrderDetail, impact: ItemChangesImpact }) {
  const locked = order.diagnosis.scopeLocked
  const returnStage = order.reapproval.returnStage?.name ?? (order.stage ? serviceOrderStageLabels[order.stage] : order.statusName)
  let notice: ReactNode
  if (impact.requiresApproval) {
    const outcome = reapprovalOutcome(order, impact.restartsExecution)
    notice = (
      <>
        Será necessária <strong>uma nova aprovação do cliente</strong>. A OS {order.reapproval.inProgress ? "permanece" : "passa para"} <strong>{approvalStageLabel(order)}</strong> e
        não avança enquanto a decisão estiver pendente; envie a nova proposta com o motivo da alteração. Após a aprovação, segue para <strong>{outcome.stageLabel}</strong> ({outcome.detail}).
      </>
    )
  } else if (impact.resumesPreviousStage) {
    notice = <>As alterações pendentes serão desfeitas e a OS retoma a etapa <strong>{returnStage}</strong>, salvo se houver uma recusa do cliente aguardando decisão.</>
  } else if (locked) {
    notice = "As alterações não mudam o escopo cobrado: não é preciso uma nova aprovação. Elas ficam registradas no histórico da OS."
  } else {
    notice = order.kind === "Orçamento" && order.diagnosis.budgetSituation === "enviado"
      ? "O orçamento enviado deixará de valer: será preciso reenviá-lo ao cliente."
      : "Os valores da OS serão recalculados."
  }

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Alterações" className="m-0 flex max-h-52 list-none flex-col overflow-y-auto py-1 [scrollbar-width:thin]">
        {impact.lines.map((line) => (
          <li className="flex min-w-0 items-start justify-between gap-3 border-b-[0.5px] border-gray-secondary py-2 last:border-b-0" key={line.key}>
            <span className="flex min-w-0 flex-col">
              <span className="text-xs font-semibold text-dark-gray-badge">{changeKindLabels[line.kind]}{line.needsApproval && " · exige aprovação"}</span>
              <span className="text-sm text-soft-black [overflow-wrap:anywhere]">{line.label}</span>
              {line.detail && <span className="text-xs text-dark-gray-badge [overflow-wrap:anywhere]">{line.detail}</span>}
            </span>
            <span className="text-sm font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{signedCurrency(line.amount)}</span>
          </li>
        ))}
      </ul>
      <dl className="m-0 grid grid-cols-3 gap-2 rounded-xl bg-light-gray-primary p-3 text-center">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs text-dark-gray-badge">{locked ? "Valor aprovado" : "Valor atual"}</dt>
          <dd className="m-0 text-sm font-semibold text-soft-black tabular-nums">{formatCurrency(impact.previousValue)}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs text-dark-gray-badge">Novo valor</dt>
          <dd className="m-0 text-sm font-semibold text-stratus-blue-primary tabular-nums">{formatCurrency(impact.newValue)}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs text-dark-gray-badge">Diferença</dt>
          <dd className={cn("m-0 text-sm font-semibold tabular-nums", impact.difference > 0 ? "text-amber-primary-badge" : impact.difference < 0 ? "text-green-check-badge" : "text-soft-black")}>{signedCurrency(impact.difference)}</dd>
        </div>
      </dl>
      {impact.difference < 0 && order.financial.received > impact.newValue && (
        <p className="m-0 text-[13px] leading-[18px] text-soft-black">
          O valor já recebido ({formatCurrency(order.financial.received)}) ficará acima do novo valor: após a aprovação, a diferença precisa ser devolvida por um reembolso antes da entrega. Os pagamentos registrados não são alterados.
        </p>
      )}
      <p className={cn("m-0 flex items-start gap-2 rounded-xl p-3 text-[13px] leading-[18px]", impact.requiresApproval ? "bg-light-amber-badge text-soft-black" : "bg-light-gray-primary text-soft-black")} role="note">
        {impact.requiresApproval && <TriangleAlert aria-hidden="true" className="mt-0.5 flex-none text-amber-primary-badge" size={16} />}
        <span>{notice}</span>
      </p>
    </div>
  )
}

// Serviços e peças da edição da OS. As alterações ficam só no formulário: o impacto no valor e no fluxo é revisado
// antes de executar as operações da API, que revalida as regras de aprovação.
export function ServiceOrderItemsEditor({ open, order, pending, changes, onChange, onDraftingChange }: ServiceOrderItemsEditorProps) {
  const { diagnosis } = order
  const [awaitingPrice, setAwaitingPriceState] = useState<Service | null>(null)
  const [servicePrice, setServicePrice] = useState("")
  const [serviceError, setServiceError] = useState("")
  const catalog = useActiveServices(open)
  // com uma proposta já enviada ao cliente, a cobrança de uma peça incluída depois precisa ser justificada
  const justifyCharges = diagnosis.scopeLocked || order.proposals.length > 0

  const setAwaitingPrice = (service: Service | null) => {
    setAwaitingPriceState(service)
    onDraftingChange(service !== null)
  }

  // após uma sincronização, itens já gravados deixam de existir na OS e saem das pendências naturalmente
  const update = (patch: Partial<ItemChanges>) => onChange((current) => ({ ...current, ...patch }))

  const activeServiceTypeIds = new Set([
    ...diagnosis.services.filter((item) => item.situation !== "remocao_pendente" && !changes.removedServiceIds.has(item.id)).map((item) => item.serviceTypeId),
    ...changes.addedServices.map((item) => item.payload.tipoServicoId),
  ])
  const usedPartIds = new Set([
    ...diagnosis.parts.filter((item) => !changes.removedPartIds.has(item.id)).map((item) => item.partId),
    ...changes.addedParts.map((item) => item.partId),
  ])

  const serviceOptions = catalog.services
    .filter((item) => !activeServiceTypeIds.has(item.id))
    .map((item) => ({ value: String(item.id), label: item.basePrice === null ? item.name : `${item.name} — ${formatCurrency(item.basePrice)}` }))

  const includeService = (service: Service, price?: number) => {
    // remover e adicionar o mesmo serviço com o mesmo valor não é uma alteração: a API restaura o item
    const unitPrice = price ?? service.basePrice
    const removed = diagnosis.services.find((item) => item.serviceTypeId === service.id && item.situation === "remocao_pendente")
    if (removed && removed.quantity === 1 && removed.unitPrice === unitPrice) {
      update({ restoredServiceIds: new Set(changes.restoredServiceIds).add(removed.id) })
      return
    }
    const payload = { tipoServicoId: service.id, quantidade: 1, ...(price !== undefined ? { valorUni: price } : {}) }
    update({ addedServices: [...changes.addedServices, { key: `service-${service.id}`, name: service.name, price: price ?? service.basePrice ?? 0, payload }] })
  }

  const selectService = (service: Service) => {
    setServiceError("")
    setServicePrice("")
    if (service.basePrice === null) {
      setAwaitingPrice(service)
      return
    }
    setAwaitingPrice(null)
    includeService(service)
  }

  const confirmPrice = () => {
    if (!awaitingPrice) return
    const normalized = servicePrice.trim()
    const price = MONEY.test(normalized) ? Number(normalized.replace(",", ".")) : null
    if (price === null || price <= 0) {
      setServiceError("Informe o valor do serviço (ex.: 150,00).")
      return
    }
    includeService(awaitingPrice, price)
    setAwaitingPrice(null)
    setServicePrice("")
  }

  const addPart = (part: NewPartItem) => {
    const removed = diagnosis.parts.find((item) => item.partId === part.partId && item.situation === "remocao_pendente")
    if (removed && removed.quantity === part.quantity && removed.charged === part.charged && removed.unitPrice === part.unitPrice) {
      update({ restoredPartIds: new Set(changes.restoredPartIds).add(removed.id) })
      return
    }
    update({ addedParts: [...changes.addedParts, part] })
  }

  const impact = itemChangesImpact(order, changes)

  const reapprovalNotice = diagnosis.scopeLocked
    ? order.kind === "Orçamento"
      ? "O orçamento já foi aprovado: incluir serviços ou peças cobradas e remover itens exige uma nova aprovação do cliente."
      : "O valor do serviço já foi acordado: incluir serviços ou peças cobradas e remover itens exige uma aprovação excepcional do cliente."
    : null

  return (
    <>
      {reapprovalNotice && (
        <p className="m-0 flex items-start gap-2 rounded-xl bg-light-amber-badge p-3 text-[13px] leading-[18px] text-soft-black" role="note">
          <TriangleAlert aria-hidden="true" className="mt-0.5 flex-none text-amber-primary-badge" size={16} />
          <span>{reapprovalNotice} Peças sem cobrança apenas ficam registradas.</span>
        </p>
      )}
      <section aria-labelledby="items-services-title" className="flex min-w-0 flex-col gap-3">
        <h3 className="m-0 text-base font-semibold text-soft-black" id="items-services-title">Serviços</h3>
        <SelectField
          disabled={pending || catalog.loading}
          error={(awaitingPrice ? undefined : serviceError) || catalog.error || undefined}
          id="items-service"
          label="Serviço"
          loading={catalog.loading}
          onValueChange={(value) => {
            const service = catalog.services.find((item) => String(item.id) === value)
            if (service) selectService(service)
          }}
          options={serviceOptions}
          placeholder="Adicionar serviço"
          searchPlaceholder="Buscar serviço"
          value={awaitingPrice ? String(awaitingPrice.id) : ""}
        />
        {awaitingPrice && (
          <div className="flex min-w-0 flex-col gap-3 min-[640px]:flex-row min-[640px]:items-end">
            <TextField
              className="min-w-0 flex-1"
              disabled={pending}
              error={serviceError || undefined}
              id="items-service-price"
              inputMode="decimal"
              label={`Valor de “${awaitingPrice.name}” (R$)`}
              onChange={(event) => {
                setServicePrice(event.target.value)
                if (serviceError) setServiceError("")
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return
                event.preventDefault()
                confirmPrice()
              }}
              placeholder="0,00"
              value={servicePrice}
            />
            <button className={cn(secondaryActionClasses, "max-[479px]:w-full")} disabled={pending} onClick={confirmPrice} type="button">Incluir serviço</button>
          </div>
        )}
        {diagnosis.services.length + changes.addedServices.length > 0 ? (
          <ul aria-label="Serviços da OS" className="m-0 flex list-none flex-col py-1.5">
            {diagnosis.services.map((item) => (
              <ItemRow
                amount={item.total}
                disabled={pending}
                key={item.id}
                name={item.quantity > 1 ? `${item.name} (${item.quantity}x)` : item.name}
                onRemove={item.situation === "remocao_pendente" ? undefined : () => update({ removedServiceIds: toggle(changes.removedServiceIds, item.id) })}
                onRestore={item.situation === "remocao_pendente" ? () => update({ restoredServiceIds: toggle(changes.restoredServiceIds, item.id) }) : undefined}
                removed={changes.removedServiceIds.has(item.id)}
                restored={changes.restoredServiceIds.has(item.id)}
                situation={item.situation}
              />
            ))}
            {changes.addedServices.map((item) => (
              <ItemRow
                amount={item.price}
                disabled={pending}
                key={item.key}
                name={item.name}
                onRemove={() => update({ addedServices: changes.addedServices.filter((added) => added.key !== item.key) })}
                removed={false}
                restored={false}
                situation="nova"
              />
            ))}
          </ul>
        ) : <p className="m-0 text-sm italic text-dark-gray-badge">Nenhum serviço na OS.</p>}
      </section>

      <section aria-labelledby="items-parts-title" className="flex min-w-0 flex-col gap-3">
        <h3 className="m-0 text-base font-semibold text-soft-black" id="items-parts-title">Peças</h3>
        <ServiceOrderPartPicker disabled={pending} enabled={open} justifyCharges={justifyCharges} onAdd={addPart} scopeLocked={diagnosis.scopeLocked} usedPartIds={usedPartIds} />
        {diagnosis.parts.length + changes.addedParts.length > 0 ? (
          <ul aria-label="Peças da OS" className="m-0 flex list-none flex-col py-1.5">
            {diagnosis.parts.map((item) => (
              <ItemRow
                amount={item.total}
                detail={item.justification}
                disabled={pending}
                key={item.id}
                name={`${item.name} (${item.quantity}x)`}
                onRemove={item.situation === "remocao_pendente" ? undefined : () => update({ removedPartIds: toggle(changes.removedPartIds, item.id) })}
                onRestore={item.situation === "remocao_pendente" ? () => update({ restoredPartIds: toggle(changes.restoredPartIds, item.id) }) : undefined}
                removed={changes.removedPartIds.has(item.id)}
                restored={changes.restoredPartIds.has(item.id)}
                situation={item.situation}
                uncharged={!item.charged}
              />
            ))}
            {changes.addedParts.map((item) => (
              <ItemRow
                amount={item.unitPrice * item.quantity}
                detail={item.justification}
                disabled={pending}
                key={item.key}
                name={`${item.name} (${item.quantity}x)`}
                onRemove={() => update({ addedParts: changes.addedParts.filter((added) => added.key !== item.key) })}
                removed={false}
                restored={false}
                situation="nova"
                uncharged={!item.charged}
              />
            ))}
          </ul>
        ) : <p className="m-0 text-sm italic text-dark-gray-badge">Nenhuma peça na OS.</p>}
      </section>

      {hasItemChanges(changes) && (
        <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge" role="status">
          Prévia: {formatCurrency(impact.newValue)} ({signedCurrency(impact.difference)} em relação a {formatCurrency(impact.previousValue)}). O impacto é revisado antes de salvar.
        </p>
      )}
    </>
  )
}
