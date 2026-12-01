import { ClipboardCheck, ClipboardPenLine, Clock, TriangleAlert, Wrench } from "lucide-react"
import type { MetricItem } from "../../types/metric"
import type { ServiceOrder, ServiceOrderKind, ServiceOrderStage } from "../../types/service-order"

export const serviceOrderStageLabels = {
  aberta: "Aberta",
  diagnostico: "Em diagnóstico",
  aprovacao: "Ag. aprovação",
  reaprovacao: "Ag. reaprovação",
  aguardando_execucao: "Ag. execução",
  execucao: "Em execução",
  pagamento: "Pagamento",
  entrega: "Ag. entrega",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
} satisfies Record<ServiceOrderStage, string>

export function serviceOrderStatusLabel(order: Pick<ServiceOrder, "stage" | "statusName">) {
  return order.stage ? serviceOrderStageLabels[order.stage] : order.statusName
}

function isInProgress(stage: ServiceOrderStage | null) {
  return stage !== null && stage !== "finalizado" && stage !== "cancelado"
}

// Mesma regra de atraso da API (GET /ordens-servico, resumo.emAtraso): prazo vencido em OS não finalizada nem cancelada.
export function isOverdue(order: Pick<ServiceOrder, "stage" | "deadline">, now = new Date()) {
  return isInProgress(order.stage) && order.deadline !== null && new Date(order.deadline) < now
}

// Categorias dos KPIs usadas também como filtro da tabela. "Em atraso" se sobrepõe às demais:
// uma OS atrasada continua contando na categoria da sua etapa.
export const SERVICE_ORDER_CATEGORIES = ["overdue", "execution", "approval", "open", "finished"] as const

export type ServiceOrderCategory = (typeof SERVICE_ORDER_CATEGORIES)[number]

// a reaprovação da OS de Serviço também aguarda a decisão do cliente
const categoryStages = {
  execution: ["execucao"],
  approval: ["aprovacao", "reaprovacao"],
  open: ["aberta"],
  finished: ["finalizado"],
} satisfies Record<Exclude<ServiceOrderCategory, "overdue">, readonly ServiceOrderStage[]>

export function matchesCategory(order: ServiceOrder, category: ServiceOrderCategory, now = new Date()) {
  if (category === "overdue") return isOverdue(order, now)
  const stages: readonly ServiceOrderStage[] = categoryStages[category]
  return order.stage !== null && stages.includes(order.stage)
}

export interface ServiceOrderMetric extends MetricItem {
  category: ServiceOrderCategory
}

const UNAVAILABLE = "—"

// Contagem exibida nos KPIs de OS (lista e Visão geral); sem a lista carregada, o valor fica indisponível.
export function countServiceOrders(orders: readonly ServiceOrder[] | null, category: ServiceOrderCategory, now = new Date()) {
  return orders ? String(orders.filter((order) => matchesCategory(order, category, now)).length) : UNAVAILABLE
}

export function serviceOrderMetrics(orders: readonly ServiceOrder[] | null, now = new Date()): ServiceOrderMetric[] {
  const count = (category: ServiceOrderCategory) => countServiceOrders(orders, category, now)

  return [
    { category: "overdue", label: "Em atraso", value: count("overdue"), icon: TriangleAlert, iconTone: "danger" },
    { category: "execution", label: "Em execução", value: count("execution"), icon: Wrench, iconTone: "oil" },
    { category: "approval", label: "Ag. aprovação", value: count("approval"), icon: Clock, iconTone: "amber" },
    { category: "open", label: "Abertas", value: count("open"), icon: ClipboardPenLine, iconTone: "blue" },
    { category: "finished", label: "Finalizados", value: count("finished"), icon: ClipboardCheck, iconTone: "green" },
  ]
}

// Nome da aba conforme o tipo: a OS sem orçamento não tem diagnóstico técnico, só o levantamento de serviços e peças.
export function itemsTabLabel(order: { kind: ServiceOrderKind }) {
  return order.kind === "Orçamento" ? "Diagnóstico" : "Serviços e peças"
}
