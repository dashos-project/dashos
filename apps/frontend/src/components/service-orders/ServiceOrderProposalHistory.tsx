import { ChevronDown } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { ProposalSituation, RefusalDecision, ServiceOrderProposal, ServiceOrderProposalItem } from "../../types/service-order"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { ServiceOrderDetailSection } from "./ServiceOrderDetailSection"

const situationLabels = {
  enviada: { label: "Aguardando decisão", className: "border-amber-primary-badge text-amber-primary-badge" },
  aprovada: { label: "Aprovada", className: "border-green-check-badge text-green-check-badge" },
  recusada: { label: "Recusada", className: "border-danger-primary text-danger-primary" },
  substituida: { label: "Substituída", className: "border-dark-gray-badge text-dark-gray-badge" },
} satisfies Record<ProposalSituation, { label: string, className: string }>

const decisionLabels = {
  reenviar: "Nova proposta enviada",
  cancelar: "OS cancelada",
  manter_anterior: "Mantida a proposta anterior",
} satisfies Record<RefusalDecision, string>

const rowClasses = "flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-2.5 last:border-b-0"

function signedCurrency(value: number) {
  return value === 0 ? formatCurrency(0) : `${value > 0 ? "+" : "−"} ${formatCurrency(Math.abs(value))}`
}

function itemSuffix(item: ServiceOrderProposalItem) {
  if (item.situation === "inclusao_pendente") return "Inclusão"
  if (item.situation === "remocao_pendente") return "Remoção"
  return null
}

function InfoRow({ label, children, valueClassName }: { label: string, children: ReactNode, valueClassName?: string }) {
  return (
    <div className={rowClasses}>
      <dt className="min-w-0 text-[13px] leading-[18px] text-dark-gray-badge">{label}</dt>
      <dd className={cn("m-0 min-w-0 text-right text-[13px] leading-[18px] font-medium text-soft-black [overflow-wrap:anywhere]", valueClassName)}>{children}</dd>
    </div>
  )
}

function Note({ label, children }: { label: string, children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-light-gray-primary px-3 py-2.5">
      <span className="text-xs leading-4 font-semibold text-dark-gray-badge">{label}</span>
      <p className="m-0 text-[13px] leading-[18px] text-soft-black [overflow-wrap:anywhere]">{children}</p>
    </div>
  )
}

function ItemList({ title, items }: { title: string, items: readonly ServiceOrderProposalItem[] }) {
  if (items.length === 0) return null
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h5 className="m-0 text-xs leading-4 font-semibold text-dark-gray-badge">{title}</h5>
      <ul className="m-0 flex list-none flex-col rounded-xl border-[0.8px] border-light-gray-badge p-0">
        {items.map((item, index) => {
          const change = itemSuffix(item)
          return (
            <li className={cn(rowClasses, "px-3")} key={`${item.name}-${index}`}>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={cn("text-[13px] leading-[18px] text-soft-black [overflow-wrap:anywhere]", item.situation === "remocao_pendente" && "text-dark-gray-badge line-through")}>
                  {item.name}{item.quantity > 1 && ` (${item.quantity}x)`}
                </span>
                {(change || !item.charged) && (
                  <span className="text-[11px] leading-[14px] text-dark-gray-badge">
                    {[change, !item.charged && "sem cobrança"].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
              <span className="flex-none text-[13px] leading-[18px] font-medium text-stratus-blue-primary tabular-nums">{formatCurrency(item.total)}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ProposalCard({ proposal, defaultOpen }: { proposal: ServiceOrderProposal, defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = useId()
  const situation = situationLabels[proposal.situation]
  const difference = proposal.previousTotal !== null ? proposal.total - proposal.previousTotal : null
  const hasItems = proposal.services.length > 0 || proposal.parts.length > 0

  return (
    <li className="flex min-w-0 flex-col rounded-xl border-[0.8px] border-light-gray-badge bg-white">
      <h4 className="m-0">
        <button
          aria-controls={bodyId}
          aria-expanded={open}
          className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-light-gray-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm leading-5 font-semibold text-soft-black">Versão {proposal.version}</span>
            {proposal.reapproval && <span className="text-xs leading-4 text-dark-gray-badge">Reaprovação</span>}
            <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-[14px] font-medium", situation.className)}>{situation.label}</span>
          </span>
          <span className="flex flex-none items-center gap-3">
            <span className="text-sm leading-5 font-semibold whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(proposal.total)}</span>
            <ChevronDown aria-hidden="true" className={cn("flex-none text-dark-gray-badge transition-transform motion-reduce:transition-none", open && "rotate-180")} size={18} />
          </span>
        </button>
      </h4>

      {open && (
        <div className="flex min-w-0 flex-col gap-3 border-t-[0.8px] border-light-gray-badge px-4 pt-1 pb-4" id={bodyId}>
          <dl className="m-0 flex min-w-0 flex-col">
            <InfoRow label="Enviada em">{formatTimestampDate(proposal.sentAt)}</InfoRow>
            {proposal.sentBy && <InfoRow label="Responsável">{proposal.sentBy.name}</InfoRow>}
            {proposal.previousTotal !== null && <InfoRow label="Valor anterior">{formatCurrency(proposal.previousTotal)}</InfoRow>}
            {difference !== null && (
              <InfoRow label="Diferença" valueClassName={cn("tabular-nums", difference > 0 && "text-amber-primary-badge", difference < 0 && "text-green-check-badge")}>
                {signedCurrency(difference)}
              </InfoRow>
            )}
            {proposal.decidedAt && <InfoRow label="Decisão em">{formatTimestampDate(proposal.decidedAt)}</InfoRow>}
          </dl>

          {proposal.reason && <Note label="Motivo da alteração">{proposal.reason}</Note>}
          {proposal.refusalReason && <Note label="Motivo da recusa">{proposal.refusalReason}</Note>}
          {proposal.viability && (
            <Note label="Avaliação técnica">
              {proposal.viability.viable ? "Viável sem os itens recusados" : "Itens indispensáveis"} — {proposal.viability.justification}
            </Note>
          )}
          {proposal.refusalDecision && (
            <Note label="Decisão após a recusa">
              {decisionLabels[proposal.refusalDecision]}{proposal.refusalDecisionNote && ` — ${proposal.refusalDecisionNote}`}
            </Note>
          )}

          {hasItems && (
            <div className="flex min-w-0 flex-col gap-3">
              <ItemList items={proposal.services} title="Serviços" />
              <ItemList items={proposal.parts} title="Peças" />
            </div>
          )}
        </div>
      )}
    </li>
  )
}

// Todas as versões ficam preservadas; a lista chega da mais recente para a mais antiga, e só a mais recente abre expandida.
export function ServiceOrderProposalHistory({ proposals }: { proposals: readonly ServiceOrderProposal[] }) {
  if (proposals.length === 0) return null
  return (
    <ServiceOrderDetailSection id="diagnosis-proposals" title="Versões da proposta">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {proposals.map((proposal, index) => <ProposalCard defaultOpen={index === 0} key={proposal.id} proposal={proposal} />)}
      </ul>
    </ServiceOrderDetailSection>
  )
}
