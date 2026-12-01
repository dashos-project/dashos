import { Info, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { ServiceOrderDetail } from "../../types/service-order"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { ServiceOrderStageBadge } from "./ServiceOrderBadges"
import { detailCardClasses } from "./ServiceOrderDetailHeader"
import { currentReapprovalProposal, reapprovalOutcome, refusalAwaitingDecision } from "./service-order-item-changes"

interface ServiceOrderReapprovalPanelProps {
  order: ServiceOrderDetail
  isAdmin: boolean
  className?: string
}

function signed(value: number) {
  return value === 0 ? formatCurrency(0) : `${value > 0 ? "+" : "−"} ${formatCurrency(Math.abs(value))}`
}

function Value({ label, children, className }: { label: string, children: ReactNode, className?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs leading-4 text-dark-gray-badge">{label}</dt>
      <dd className={cn("m-0 text-sm leading-5 font-semibold text-soft-black tabular-nums", className)}>{children}</dd>
    </div>
  )
}

// Aviso da alteração do escopo aprovado: impacto no valor, situação da nova proposta e etapa de origem. As decisões
// (enviar, avaliar, manter a proposta anterior ou cancelar) ficam no menu de ações da OS.
export function ServiceOrderReapprovalPanel({ order, isAdmin, className }: ServiceOrderReapprovalPanelProps) {
  const { reapproval } = order
  if (!reapproval.inProgress) return null

  const proposal = currentReapprovalProposal(order)
  const refused = refusalAwaitingDecision(order)
  const sent = proposal?.situation === "enviada"
  const returnStage = reapproval.returnStage
  const outcome = reapprovalOutcome(order)

  let status: ReactNode
  if (refused) {
    status = <>O cliente recusou a proposta <strong className="font-semibold">v{refused.version}</strong>{refused.refusalReason && <>: “{refused.refusalReason}”</>}. Escolha no menu de ações como prosseguir.</>
  } else if (sent && proposal) {
    status = <>Proposta <strong className="font-semibold">v{proposal.version}</strong> enviada em {formatTimestampDate(proposal.sentAt)}, aguardando a decisão do cliente.</>
  } else {
    status = "Envie a nova proposta ao cliente informando o motivo da alteração. A OS não avança enquanto a aprovação estiver pendente."
  }

  return (
    <section aria-labelledby="reapproval-title" className={cn(detailCardClasses, "flex min-w-0 flex-col gap-4 p-4 min-[768px]:p-5", className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="m-0 flex items-center gap-2 text-base leading-5 font-semibold text-soft-black" id="reapproval-title">
          <TriangleAlert aria-hidden="true" className="flex-none text-amber-primary-badge" size={18} />
          Nova aprovação necessária
        </h2>
        <p className="m-0 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]">{status}</p>
      </div>

      <dl className="m-0 grid grid-cols-2 gap-3 rounded-xl bg-light-gray-primary p-3 min-[640px]:grid-cols-4 min-[640px]:p-4">
        <Value label="Valor aprovado">{formatCurrency(reapproval.previousValue ?? 0)}</Value>
        <Value className="text-stratus-blue-primary" label="Novo valor">{formatCurrency(reapproval.newValue)}</Value>
        <Value className="text-amber-primary-badge" label="Diferença">{signed(reapproval.difference)}</Value>
        <Value label="Itens pendentes">{reapproval.pendingItems}</Value>
      </dl>

      {refused?.viability && (
        <p className={cn("m-0 rounded-xl p-3 text-[13px] leading-[18px] text-soft-black [overflow-wrap:anywhere]", refused.viability.viable ? "bg-light-green-check-badge" : "bg-light-danger")}>
          <strong className="font-semibold">Avaliação técnica:</strong> {refused.viability.viable ? "o serviço aprovado continua viável sem os itens recusados." : "os itens recusados são indispensáveis; não é possível continuar com a proposta anterior."}
          {" "}{refused.viability.justification}
          {refused.viability.evaluatedBy && <> — {refused.viability.evaluatedBy.name}</>}
        </p>
      )}

      {refused && !isAdmin && (
        <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge">Somente administradores decidem como prosseguir após a recusa. O técnico pode registrar a avaliação técnica.</p>
      )}

      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] leading-[18px] text-soft-black">
        <span className="font-medium">Etapa de origem:</span>
        {returnStage
          ? <ServiceOrderStageBadge className="px-2.5 py-0.5 text-xs leading-4 font-medium" label={returnStage.name} stage={returnStage.stage} />
          : <span className="text-dark-gray-badge">Não informada</span>}
      </div>

      <p className="m-0 flex items-start gap-2 border-t-[0.8px] border-light-gray-badge pt-3 text-[13px] leading-[18px] text-dark-gray-badge">
        <Info aria-hidden="true" className="mt-px size-4 flex-none" strokeWidth={1.8} />
        <span>
          Após a aprovação, a OS segue para <strong className="font-semibold text-soft-black">{outcome.stageLabel}</strong> ({outcome.detail}).
        </span>
      </p>
    </section>
  )
}
