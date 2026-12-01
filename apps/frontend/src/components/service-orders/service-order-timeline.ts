import type { ServiceOrderDetail, ServiceOrderStage } from "../../types/service-order"

export type TimelineStepState = "complete" | "current" | "upcoming" | "canceled" | "rejected"

export interface TimelineStep {
  key: string
  label: string
  state: TimelineStepState
}

type StepKey = "opened" | "diagnosis" | "approval" | "awaitingExecution" | "execution" | "payment" | "delivery"

const STEP_LABELS = {
  opened: "OS aberta",
  diagnosis: "Em diagnóstico",
  approval: "Ag. aprovação",
  awaitingExecution: "Ag. execução",
  execution: "Em execução",
  payment: "Pagamento",
  delivery: "Entrega",
} satisfies Record<StepKey, string>

// A OS sem orçamento (Serviço) não passa por diagnóstico, aprovação nem pela espera da execução (mesmo fluxo da API).
const BUDGET_STEPS: readonly StepKey[] = ["opened", "diagnosis", "approval", "awaitingExecution", "execution", "payment", "delivery"]
const SERVICE_STEPS: readonly StepKey[] = ["opened", "execution", "payment", "delivery"]

// Cada evento do histórico registra a etapa em que a OS ficou. Como a reaprovação pode fazer a OS voltar etapas, a
// etapa anterior ao cancelamento é a do último evento registrado fora do cancelamento.
function stageBeforeCancel(order: ServiceOrderDetail): ServiceOrderStage | null {
  const entries = [...order.history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return entries.find((entry) => entry.stage !== null && entry.stage !== "cancelado")?.stage ?? null
}

// Etapa da timeline em que a OS está. Na OS aberta, a próxima etapa (diagnóstico ou execução) ainda não começou.
function activeStep(stage: ServiceOrderStage, order: ServiceOrderDetail): StepKey | null {
  switch (stage) {
    case "aberta":
      return order.kind === "Orçamento" ? "diagnosis" : "execution"
    case "diagnostico":
      return "diagnosis"
    case "aprovacao":
      return "approval"
    // a OS de Serviço não tem a etapa de aprovação: a reaprovação aparece no lugar da etapa de onde a OS saiu
    case "reaprovacao": {
      const returnStage = order.reapproval.returnStage?.stage
      return returnStage && returnStage !== "reaprovacao" ? activeStep(returnStage, order) : "execution"
    }
    case "aguardando_execucao":
      return order.kind === "Orçamento" ? "awaitingExecution" : "execution"
    case "execucao":
      return "execution"
    case "pagamento":
      return "payment"
    case "entrega":
      return "delivery"
    case "finalizado":
    case "cancelado":
      return null
  }
}

export function serviceOrderTimeline(order: ServiceOrderDetail): TimelineStep[] {
  const steps = order.kind === "Orçamento" ? BUDGET_STEPS : SERVICE_STEPS
  const canceled = order.stage === "cancelado"
  const stage = canceled ? stageBeforeCancel(order) : order.stage
  const activeKey = stage ? activeStep(stage, order) : null
  const active = activeKey ? steps.indexOf(activeKey) : stage === "finalizado" ? steps.length : 1
  const rejected = (stage === "aprovacao" || stage === "reaprovacao") && order.diagnosis.budgetSituation === "recusado"

  return steps.map((key, index) => {
    const label = stage === "reaprovacao" && index === active ? "Ag. reaprovação" : STEP_LABELS[key]
    if (index === 0) return { key, label, state: "complete" }
    if (!stage && !canceled) return { key, label, state: "upcoming" }
    if (index < active) return { key, label, state: "complete" }
    if (index > active) return { key, label, state: "upcoming" }
    if (canceled) return { key, label, state: "canceled" }
    if (rejected) return { key, label, state: "rejected" }
    if (stage === "aberta") return { key, label, state: "upcoming" }
    return { key, label, state: "current" }
  })
}

export function currentTimelineStep(steps: readonly TimelineStep[]) {
  return steps.find((step) => step.state !== "complete" && step.state !== "upcoming")
    ?? steps.findLast((step) => step.state === "complete")
    ?? steps[0]
}
