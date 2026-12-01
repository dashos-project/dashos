import { Stethoscope } from "lucide-react"
import { cn } from "../../lib/utils"
import type { ServiceOrderDetail, ServiceOrderDetailPart, ServiceOrderDetailService } from "../../types/service-order"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { ListEmptyState } from "../ListStatus"
import { ListTotalRow, SelectedServicesList } from "./SelectedServicesList"
import { ServiceOrderItemSituationBadge } from "./ServiceOrderBadges"
import { ServiceOrderDetailSection } from "./ServiceOrderDetailSection"
import { ServiceOrderProposalHistory } from "./ServiceOrderProposalHistory"
import { boxClasses, NotInformed, ReviewItem, valueClasses } from "./ServiceOrderInfo"

function hasDiagnosis(order: ServiceOrderDetail) {
  const { diagnosis } = order
  return diagnosis.report !== null || diagnosis.services.length > 0 || diagnosis.parts.length > 0
}

// O resumo financeiro aparece assim que a OS pode receber (ou já recebeu) pagamentos. Na OS de Orçamento, o valor
// cobrado só existe depois da aprovação.
function showsPayment(order: ServiceOrderDetail) {
  return order.financial.payments.length > 0 || order.actions.includes("registrar_pagamento") || order.actions.includes("confirmar_pagamento")
    || order.stage === "entrega" || order.stage === "finalizado"
}

function ValueRow({ label, value }: { label: string, value: number }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-3 last:border-b-0">
      <dt className="min-w-0 text-sm leading-[normal] text-soft-black">{label}</dt>
      <dd className="m-0 text-sm leading-[normal] font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(value)}</dd>
    </div>
  )
}

// Totais consolidados pela API (valorServicos + valorPecas e, na venda da OS, os recebimentos e o saldo), no mesmo
// formato das listas de serviços e peças. O saldo pendente fecha o card com o destaque das linhas de total.
function OrderValues({ order }: { order: ServiceOrderDetail }) {
  const { totals } = order.diagnosis
  const { financial } = order
  const payment = showsPayment(order)
  // na reaprovação o total já inclui as alterações pendentes; o valor aprovado segue sendo o cobrado
  const budgetApproved = (order.kind === "Orçamento" || order.reapproval.inProgress) && totals.approved !== null

  return (
    <ServiceOrderDetailSection id="diagnosis-values" title="Valores">
      <div className="flex min-w-0 flex-col rounded-xl border-[0.8px] border-light-gray-badge bg-white px-4 py-1.5">
        <dl className="m-0 flex flex-col">
          <ValueRow label={order.reapproval.inProgress ? "Total proposto" : "Total da OS"} value={totals.total} />
          {budgetApproved && totals.approved !== null && <ValueRow label="Valor total aprovado" value={totals.approved} />}
          {payment && financial.productsValue > 0 && <ValueRow label="Produtos da venda" value={financial.productsValue} />}
          {payment && <ValueRow label="Total recebido" value={financial.received} />}
          {financial.refunded > 0 && <ValueRow label="Reembolsado" value={financial.refunded} />}
          {financial.creditToReturn > 0 && <ValueRow label="Crédito a devolver ao cliente" value={financial.creditToReturn} />}
        </dl>
        {payment && <ListTotalRow className="mt-1" total={{ label: "Saldo pendente", value: financial.balance }} />}
      </div>
      {payment && financial.payments.length > 0 && (
        <div className="flex min-w-0 flex-col rounded-xl border-[0.8px] border-light-gray-badge bg-white px-4 py-1.5">
          <h4 className="m-0 pt-2.5 text-sm font-semibold text-soft-black">Recebimentos</h4>
          <ul className="m-0 flex list-none flex-col p-0">
            {financial.payments.map((item) => (
              <li className={cn("flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-3 last:border-b-0", !item.valid && "opacity-60")} key={item.id}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm text-soft-black [overflow-wrap:anywhere]">{item.method}{item.installments > 1 && ` · ${item.installments}x`}</span>
                  <span className="text-xs text-dark-gray-badge">{formatTimestampDate(item.date)}{!item.valid && " · não contabilizado"}</span>
                </span>
                <span className="text-sm font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(item.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {financial.refunds.length > 0 && (
        <div className="flex min-w-0 flex-col rounded-xl border-[0.8px] border-light-gray-badge bg-white px-4 py-1.5">
          <h4 className="m-0 pt-2.5 text-sm font-semibold text-soft-black">Reembolsos</h4>
          <ul className="m-0 flex list-none flex-col p-0">
            {financial.refunds.map((item) => (
              <li className="flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-3 last:border-b-0" key={item.id}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm text-soft-black [overflow-wrap:anywhere]">{item.method} · {item.reason}</span>
                  <span className="text-xs text-dark-gray-badge">{formatTimestampDate(item.date)}{item.user && ` · ${item.user.name}`}</span>
                </span>
                <span className="text-sm font-medium whitespace-nowrap text-danger-primary tabular-nums">− {formatCurrency(item.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ServiceOrderDetailSection>
  )
}

function serviceMeta(item: ServiceOrderDetailService) {
  return item.situation === "vigente" ? null : <span className="flex flex-wrap gap-1.5"><ServiceOrderItemSituationBadge situation={item.situation} /></span>
}

function partMeta(item: ServiceOrderDetailPart) {
  if (item.situation === "vigente" && !item.justification) return null
  return (
    <span className="flex min-w-0 flex-col gap-1">
      {item.situation !== "vigente" && (
        <span className="flex flex-wrap gap-1.5">
          <ServiceOrderItemSituationBadge situation={item.situation} />
        </span>
      )}
      {item.justification && <span className="text-xs leading-4 text-dark-gray-badge [overflow-wrap:anywhere]">{item.justification}</span>}
    </span>
  )
}

// Valor atribuído à peça: o cobrado quando há cobrança; sem cobrança (peças definidas no diagnóstico), o preço de
// venda cadastrado multiplicado pela quantidade. Nulo quando a peça não tem preço cadastrado.
function partValue(part: ServiceOrderDetailPart) {
  if (part.charged) return part.total
  return part.registeredPrice === null ? null : part.registeredPrice * part.quantity
}

interface ServiceOrderDiagnosisTabProps {
  order: ServiceOrderDetail
  canRemoveServices: boolean
  removeDisabled: boolean
  onRemoveService: (service: ServiceOrderDetailService) => void
}

export function ServiceOrderDiagnosisTab({ order, canRemoveServices, removeDisabled, onRemoveService }: ServiceOrderDiagnosisTabProps) {
  const { diagnosis } = order
  const budget = order.kind === "Orçamento"
  const partsTotal = diagnosis.parts.reduce((sum, part) => sum + (partValue(part) ?? 0), 0)

  if (budget && !hasDiagnosis(order)) {
    return (
      <ListEmptyState
        description={order.stage === "aberta"
          ? "Inicie o diagnóstico pelo menu de ações para registrar o laudo técnico e os serviços do orçamento."
          : "Ainda não existem informações de diagnóstico registradas para esta OS."}
        icon={Stethoscope}
        title="Nenhum diagnóstico registrado"
      />
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 min-[768px]:gap-4">
      {budget && (
        <ServiceOrderDetailSection id="diagnosis-report" title="Diagnóstico">
          <ReviewItem className={boxClasses} label="Laudo técnico">
            {diagnosis.report ? <p className={cn(valueClasses, "whitespace-pre-line")}>{diagnosis.report}</p> : <NotInformed>Laudo ainda não registrado</NotInformed>}
          </ReviewItem>
          {diagnosis.technicalNotes && (
            <ReviewItem className={boxClasses} label="Observações técnicas">
              <p className={cn(valueClasses, "whitespace-pre-line")}>{diagnosis.technicalNotes}</p>
            </ReviewItem>
          )}
        </ServiceOrderDetailSection>
      )}

      <div className="grid min-w-0 gap-3 min-[768px]:gap-4 @min-[720px]/tab:grid-cols-2">
        <ServiceOrderDetailSection id="diagnosis-services" title="Serviços">
          {diagnosis.services.length > 0 ? (
            <SelectedServicesList
              className="border-0 px-0 py-0"
              label="Serviços da OS"
              meta={serviceMeta}
              onRemove={canRemoveServices ? onRemoveService : undefined}
              pageSize={5}
              price={(item) => item.total}
              removeDisabled={removeDisabled}
              services={diagnosis.services}
              total={{ label: "Total de serviços", value: diagnosis.totals.labor }}
            />
          ) : <NotInformed>Nenhum serviço adicionado</NotInformed>}
        </ServiceOrderDetailSection>

        <ServiceOrderDetailSection id="diagnosis-parts" title="Peças">
          {diagnosis.parts.length > 0 ? (
            <SelectedServicesList
              className="border-0 px-0 py-0"
              label="Peças da OS"
              meta={partMeta}
              missingPriceLabel="Sem preço cadastrado"
              pageSize={5}
              price={partValue}
              services={diagnosis.parts.map((part) => ({ ...part, name: `${part.name} (${part.quantity}x)` }))}
              total={{ label: "Total de peças", value: partsTotal }}
            />
          ) : <NotInformed>Nenhuma peça adicionada</NotInformed>}
        </ServiceOrderDetailSection>
      </div>

      <OrderValues order={order} />
      <ServiceOrderProposalHistory proposals={order.proposals} />
    </div>
  )
}
