import type { AddServiceOrderPartPayload } from "../../services/service-orders-api"
import type { ServiceOrderDetail, ServiceOrderDetailPart, ServiceOrderDetailService, ServiceOrderProposal, ServiceOrderStage } from "../../types/service-order"
import { serviceOrderStageLabels } from "./service-order-stages"

export interface NewServiceItem {
  key: string
  name: string
  price: number
  payload: { tipoServicoId: number, quantidade: number, valorUni?: number }
}

export interface NewPartItem {
  key: string
  partId: string
  name: string
  quantity: number
  charged: boolean
  // valor unitário cobrado; zero quando a peça não é cobrada
  unitPrice: number
  justification: string | null
  // peça sem cobrança marcada para aguardar a aprovação do cliente (só com o escopo travado)
  requiresApproval?: boolean
  payload: AddServiceOrderPartPayload
}

// Alterações acumuladas no modal; nada é gravado até a confirmação.
export interface ItemChanges {
  addedServices: NewServiceItem[]
  addedParts: NewPartItem[]
  // itens existentes removidos (vigentes) ou inclusões pendentes desfeitas
  removedServiceIds: ReadonlySet<string>
  removedPartIds: ReadonlySet<string>
  // remoções pendentes desfeitas: o mesmo item é adicionado de novo e a API o restaura
  restoredServiceIds: ReadonlySet<string>
  restoredPartIds: ReadonlySet<string>
}

export const emptyItemChanges: ItemChanges = {
  addedServices: [],
  addedParts: [],
  removedServiceIds: new Set(),
  removedPartIds: new Set(),
  restoredServiceIds: new Set(),
  restoredPartIds: new Set(),
}

// Avisa o formulário sobre cada operação já gravada, para que uma nova tentativa após falha não a repita.
export interface ItemChangesProgress {
  onServiceRemoved: (id: string) => void
  onPartRemoved: (id: string) => void
  onServiceRestored: (id: string) => void
  onPartRestored: (id: string) => void
  onServiceAdded: (key: string) => void
  onPartAdded: (key: string) => void
}

const without = <T,>(set: ReadonlySet<T>, value: T) => {
  const next = new Set(set)
  next.delete(value)
  return next
}

// Progresso das operações já gravadas, para que uma nova tentativa após falha não as repita.
export function itemChangesProgress(setChanges: (update: (current: ItemChanges) => ItemChanges) => void): ItemChangesProgress {
  return {
    onServiceRemoved: (id) => setChanges((current) => ({ ...current, removedServiceIds: without(current.removedServiceIds, id) })),
    onPartRemoved: (id) => setChanges((current) => ({ ...current, removedPartIds: without(current.removedPartIds, id) })),
    onServiceRestored: (id) => setChanges((current) => ({ ...current, restoredServiceIds: without(current.restoredServiceIds, id) })),
    onPartRestored: (id) => setChanges((current) => ({ ...current, restoredPartIds: without(current.restoredPartIds, id) })),
    onServiceAdded: (key) => setChanges((current) => ({ ...current, addedServices: current.addedServices.filter((item) => item.key !== key) })),
    onPartAdded: (key) => setChanges((current) => ({ ...current, addedParts: current.addedParts.filter((item) => item.key !== key) })),
  }
}

export function hasItemChanges(changes: ItemChanges) {
  return changes.addedServices.length > 0 || changes.addedParts.length > 0 || changes.removedServiceIds.size > 0
    || changes.removedPartIds.size > 0 || changes.restoredServiceIds.size > 0 || changes.restoredPartIds.size > 0
}

export function restorePartPayload(part: ServiceOrderDetailPart): AddServiceOrderPartPayload {
  if (!part.charged) return { pecaId: part.partId, quantidade: part.quantity, cobrar: false }
  const manual = part.registeredPrice === null || part.registeredPrice !== part.unitPrice
  return {
    pecaId: part.partId,
    quantidade: part.quantity,
    cobrar: true,
    ...(manual ? { valorUnitario: part.unitPrice, justificativa: part.justification ?? undefined } : {}),
  }
}

export function restoreServicePayload(service: ServiceOrderDetailService) {
  return { tipoServicoId: service.serviceTypeId, quantidade: service.quantity, valorUni: service.unitPrice }
}

export type ChangeKind = "added" | "removed" | "restored" | "undone"

export interface ChangeLine {
  key: string
  kind: ChangeKind
  label: string
  // efeito no valor proposto (positivo: acréscimo)
  amount: number
  // a alteração depende da aprovação do cliente
  needsApproval: boolean
  detail?: string
}

export interface ItemChangesImpact {
  lines: ChangeLine[]
  // valor aprovado vigente (ou o total atual quando nada foi aprovado ainda)
  previousValue: number
  newValue: number
  difference: number
  requiresApproval: boolean
  // todas as alterações pendentes foram desfeitas: a OS retoma a etapa anterior à reaprovação
  resumesPreviousStage: boolean
  // após a aprovação, a OS precisa iniciar a execução de novo (há serviço ou peça incluídos pendentes)
  restartsExecution: boolean
}

// Prévia local das regras da API (reaprovacao.ts): com o escopo já acordado, incluir serviço ou peça cobrada e remover
// item vigente ficam pendentes da aprovação do cliente; peça sem cobrança não altera o valor e só exige aprovação quando
// o usuário indica que ela muda o escopo autorizado. O
// valor oficial é recalculado pela API ao gravar.
export function itemChangesImpact(order: ServiceOrderDetail, changes: ItemChanges): ItemChangesImpact {
  const { diagnosis, reapproval } = order
  const locked = diagnosis.scopeLocked
  const lines: ChangeLine[] = []

  for (const service of diagnosis.services) {
    if (changes.removedServiceIds.has(service.id)) {
      const undo = service.situation === "inclusao_pendente"
      lines.push({ key: `s-${service.id}`, kind: undo ? "undone" : "removed", label: service.name, amount: -service.total, needsApproval: locked && !undo })
    } else if (changes.restoredServiceIds.has(service.id)) {
      lines.push({ key: `s-${service.id}`, kind: "restored", label: service.name, amount: service.total, needsApproval: false })
    }
  }
  for (const part of diagnosis.parts) {
    const label = `${part.name} (${part.quantity}x)`
    if (changes.removedPartIds.has(part.id)) {
      const undo = part.situation === "inclusao_pendente"
      lines.push({ key: `p-${part.id}`, kind: undo ? "undone" : "removed", label, amount: -part.total, needsApproval: locked && !undo && part.charged })
    } else if (changes.restoredPartIds.has(part.id)) {
      lines.push({ key: `p-${part.id}`, kind: "restored", label, amount: part.total, needsApproval: false })
    }
  }
  for (const service of changes.addedServices) {
    lines.push({ key: service.key, kind: "added", label: service.name, amount: service.price, needsApproval: locked })
  }
  for (const part of changes.addedParts) {
    lines.push({
      key: part.key,
      kind: "added",
      label: `${part.name} (${part.quantity}x)`,
      amount: part.unitPrice * part.quantity,
      needsApproval: locked && (part.charged || part.requiresApproval === true),
      detail: part.charged
        ? part.justification ?? undefined
        : part.requiresApproval ? "Sem cobrança, aguarda a aprovação do cliente" : "Sem cobrança: não altera o valor da OS",
    })
  }

  const newValue = round(diagnosis.totals.total + lines.reduce((sum, line) => sum + line.amount, 0))
  const previousValue = reapproval.inProgress && reapproval.previousValue !== null
    ? reapproval.previousValue
    : locked ? diagnosis.totals.approved ?? diagnosis.totals.total : diagnosis.totals.total

  const pendingBefore = diagnosis.services.filter((item) => item.situation !== "vigente").length
    + diagnosis.parts.filter((item) => item.situation !== "vigente").length
  const resolved = lines.filter((line) => line.kind === "undone" || line.kind === "restored").length
  const pendingAfter = pendingBefore - resolved + lines.filter((line) => line.needsApproval).length

  const inclusionsBefore = [...diagnosis.services, ...diagnosis.parts]
    .filter((item) => item.situation === "inclusao_pendente" && !changes.removedServiceIds.has(item.id) && !changes.removedPartIds.has(item.id)).length
  const inclusionsAdded = lines.filter((line) => line.kind === "added" && line.needsApproval).length

  return {
    lines,
    previousValue,
    newValue,
    difference: round(newValue - previousValue),
    requiresApproval: locked && pendingAfter > 0,
    resumesPreviousStage: reapproval.inProgress && pendingAfter === 0,
    restartsExecution: inclusionsBefore + inclusionsAdded > 0,
  }
}

function round(value: number) {
  return Math.round(value * 100) / 100
}

export function approvalStageLabel(order: Pick<ServiceOrderDetail, "kind">) {
  return order.kind === "Orçamento" ? serviceOrderStageLabels.aprovacao : serviceOrderStageLabels.reaprovacao
}

// Etapa em que a execução volta a ser iniciada após a aprovação de itens incluídos.
export function stageAfterReapproval(order: Pick<ServiceOrderDetail, "kind">): ServiceOrderStage {
  return order.kind === "Orçamento" ? "aguardando_execucao" : "aberta"
}

export function hasPendingInclusions(order: ServiceOrderDetail) {
  return [...order.diagnosis.services, ...order.diagnosis.parts].some((item) => item.situation === "inclusao_pendente")
}

export interface ReapprovalOutcome {
  stageLabel: string
  // complemento exibido após o nome da etapa
  detail: string
}

// Mesma regra da API (aprovar-orcamento): com serviço ou peça incluídos, a OS volta a aguardar o início da execução
// e a manutenção precisa ser iniciada de novo; sem inclusões, retoma a etapa de origem e a manutenção continua valendo.
export function reapprovalOutcome(order: ServiceOrderDetail, restartsExecution = hasPendingInclusions(order)): ReapprovalOutcome {
  const origin = order.reapproval.inProgress
    ? order.reapproval.returnStage?.name ?? null
    : order.stage ? serviceOrderStageLabels[order.stage] : order.statusName
  if (restartsExecution || !origin) {
    return {
      stageLabel: serviceOrderStageLabels[stageAfterReapproval(order)],
      detail: order.kind === "Orçamento" ? "aguardando o início da execução" : "aguardando o início da manutenção",
    }
  }
  return { stageLabel: origin, detail: "etapa de origem; a manutenção já iniciada continua valendo" }
}

// proposta mais recente do ciclo de reaprovação (a lista chega da mais recente para a mais antiga)
export function currentReapprovalProposal(order: ServiceOrderDetail): ServiceOrderProposal | null {
  const latest = order.proposals[0]
  return order.reapproval.inProgress && latest?.reapproval ? latest : null
}

// recusa do cliente ainda sem decisão do Admin (reenviar, cancelar ou manter a proposta anterior)
export function refusalAwaitingDecision(order: ServiceOrderDetail) {
  const proposal = currentReapprovalProposal(order)
  return proposal?.situation === "recusada" && proposal.refusalDecision === null ? proposal : null
}
