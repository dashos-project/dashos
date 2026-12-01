import { TriangleAlert } from "lucide-react"
import { cn } from "../../lib/utils"
import type { ServiceOrderItemSituation, ServiceOrderKind, ServiceOrderStage, ServiceOrderStatus } from "../../types/service-order"

const kindToneClasses = {
  Serviço: "bg-light-navy-blue-badge text-navy-blue-badge",
  Orçamento: "bg-light-violet-badge text-indigo-badge",
} satisfies Record<ServiceOrderKind, string>

const statusToneClasses = {
  Aberta: "border-regal-blue-primary text-regal-blue-primary",
  "Em execução": "border-stratus-blue-primary text-stratus-blue-primary",
  "Ag. peça": "border-dark-gray-badge text-dark-gray-badge",
  "Ag. aprovação": "border-amber-primary-badge text-amber-primary-badge",
  Pagamento: "border-pink-badge-primary text-pink-badge-primary",
  Finalizado: "border-green-check-badge text-green-check-badge",
} satisfies Record<ServiceOrderStatus, string>

const unknownStageToneClasses = "border-dark-gray-badge text-dark-gray-badge"

const stageToneClasses = {
  aberta: statusToneClasses.Aberta,
  diagnostico: "border-indigo-badge text-indigo-badge",
  aprovacao: statusToneClasses["Ag. aprovação"],
  reaprovacao: statusToneClasses["Ag. aprovação"],
  aguardando_execucao: "border-navy-blue-badge text-navy-blue-badge",
  execucao: statusToneClasses["Em execução"],
  pagamento: statusToneClasses.Pagamento,
  entrega: "border-green-oil-badge text-green-oil-badge",
  finalizado: statusToneClasses.Finalizado,
  cancelado: "border-danger-primary text-danger-primary",
} satisfies Record<ServiceOrderStage, string>

interface BadgeProps {
  className?: string
}

export function ServiceOrderKindBadge({ kind, className }: BadgeProps & { kind: ServiceOrderKind }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center justify-center rounded-full text-center", kindToneClasses[kind], className)}>
      {kind}
    </span>
  )
}

export function ServiceOrderStatusBadge({ status, className }: BadgeProps & { status: ServiceOrderStatus }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center justify-center rounded-full border text-center", statusToneClasses[status], className)}>
      {status}
    </span>
  )
}

export function ServiceOrderStageBadge({ stage, label, className }: BadgeProps & { stage: ServiceOrderStage | null, label: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center justify-center rounded-full border text-center", stage ? stageToneClasses[stage] : unknownStageToneClasses, className)}>
      {label}
    </span>
  )
}

export function ServiceOrderOverdueBadge({ className }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[10px] leading-[13px] font-normal whitespace-nowrap text-danger-primary", className)}>
      <TriangleAlert aria-hidden="true" className="flex-none" size={10} strokeWidth={2} />
      Em atraso
    </span>
  )
}

const itemBadgeClasses = "inline-flex min-w-0 items-center rounded-full border px-2 py-0.5 text-[11px] leading-[14px] font-medium whitespace-nowrap"

const itemSituationBadges = {
  inclusao_pendente: { label: "Inclusão pendente", className: "border-amber-primary-badge text-amber-primary-badge" },
  remocao_pendente: { label: "Remoção pendente", className: "border-danger-primary text-danger-primary" },
} satisfies Record<Exclude<ServiceOrderItemSituation, "vigente">, { label: string, className: string }>

// Item alterado depois da aprovação, aguardando a decisão do cliente.
export function ServiceOrderItemSituationBadge({ situation, className }: BadgeProps & { situation: ServiceOrderItemSituation }) {
  if (situation === "vigente") return null
  const badge = itemSituationBadges[situation]
  return <span className={cn(itemBadgeClasses, badge.className, className)}>{badge.label}</span>
}

export function ServiceOrderUnchargedBadge({ className }: BadgeProps) {
  return <span className={cn(itemBadgeClasses, "border-dark-gray-badge text-dark-gray-badge", className)}>Sem cobrança</span>
}
