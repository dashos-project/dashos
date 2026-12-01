import {
  BadgeDollarSign,
  Check,
  ClipboardPen,
  ClipboardCheck,
  CircleCheck,
  ClipboardList,
  FileX,
  History,
  PackageCheck,
  Printer,
  RotateCcw,
  Undo2,
  Search,
  Send,
  SquarePen,
  Stethoscope,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react"
import { Tabs } from "radix-ui"
import { useState, type ReactNode } from "react"
import { useParams } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { ListEmptyState, ListErrorState } from "../components/ListStatus"
import { PaymentModal } from "../components/payments/PaymentModal"
import { ServiceOrderActionsPanel, ServiceOrderFlowActions, ServiceOrderMoreActions, type ServiceOrderMenuAction } from "../components/service-orders/ServiceOrderActionsMenu"
import { itemsTabLabel, serviceOrderStageLabels } from "../components/service-orders/service-order-stages"
import { detailCardClasses, ServiceOrderDetailHeader } from "../components/service-orders/ServiceOrderDetailHeader"
import { ServiceOrderDetailSkeleton } from "../components/service-orders/ServiceOrderDetailSkeleton"
import { ServiceOrderDiagnosisModal, type DiagnosisDraft, type DiagnosisProgress } from "../components/service-orders/ServiceOrderDiagnosisModal"
import { ServiceOrderDiagnosisTab } from "../components/service-orders/ServiceOrderDiagnosisTab"
import { ServiceOrderEditModal, type ServiceOrderEditDraft } from "../components/service-orders/ServiceOrderEditModal"
import type { ItemChangesProgress } from "../components/service-orders/service-order-item-changes"
import { reapprovalOutcome, refusalAwaitingDecision, restorePartPayload, restoreServicePayload } from "../components/service-orders/service-order-item-changes"
import { ServiceOrderReapprovalPanel } from "../components/service-orders/ServiceOrderReapprovalPanel"
import { requiredOrderParts, stockShortageMessage, stockShortages } from "../components/service-orders/service-order-stock"
import {
  ServiceOrderCancelSettlementDialog,
  ServiceOrderKeepPreviousDialog,
  ServiceOrderRefundDialog,
  ServiceOrderViabilityDialog,
} from "../components/service-orders/ServiceOrderReapprovalDialogs"
import { ServiceOrderOverviewTab } from "../components/service-orders/ServiceOrderOverviewTab"
import { ServiceOrderReasonDialog } from "../components/service-orders/ServiceOrderReasonDialog"
import { ServiceOrderTechnicianDialog } from "../components/service-orders/ServiceOrderTechnicianDialog"
import { ServiceOrderTimeline } from "../components/service-orders/ServiceOrderTimeline"
import { formPageTitleClasses, formScrollbarClasses } from "../components/ui/form-layout"
import { apiErrorMessage, useServiceOrderDetail, type MutationFeedback } from "../hooks/useServiceOrderDetail"
import { useCanHandlePayments, useIsAdmin } from "../hooks/useSession"
import { useToast } from "../hooks/useToast"
import { cn } from "../lib/utils"
import { toApiError } from "../services/http/errors/to-api-error"
import { listParts } from "../services/parts-api"
import {
  addServiceOrderPart,
  addServiceOrderService,
  approveBudget,
  assignTechnician,
  cancelServiceOrder,
  confirmServiceOrderPayment,
  deliverServiceOrder,
  evaluateViability,
  getServiceOrderPrintHtml,
  keepPreviousProposal,
  markReady,
  registerServiceOrderPayment,
  registerServiceOrderRefund,
  rejectBudget,
  removeServiceOrderPart,
  removeServiceOrderService,
  sendProposal,
  startDiagnosis,
  startExecution,
  startMaintenance,
  updateDeadline,
  updateServiceOrder,
  updateDiagnosis,
} from "../services/service-orders-api"
import type { ServiceOrderAction, ServiceOrderDetail as ServiceOrderDetailData, ServiceOrderDetailService } from "../types/service-order"
import { formatCurrency } from "../utils/format-currency"

type ConfirmableAction = "enviar_proposta" | "reenviar_proposta" | "aprovar_orcamento" | "iniciar_manutencao" | "marcar_pronto" | "entregar"

type OpenDialog =
  | { kind: "confirm", action: ConfirmableAction }
  | { kind: "technician", action: "iniciar_manutencao" }
  | { kind: "diagnosis", mode: "create" | "edit" }
  | { kind: "refund", limit: number, suggested: number, context: string, returnTo?: "cancelSettlement" }
  | { kind: "reject" | "cancel" | "payment" | "paymentReview" | "edit" | "sendReapproval" | "viability" | "keepPrevious" | "cancelSettlement" }

interface ConfirmCopy {
  title: string
  description: ReactNode
  confirmLabel: string
  pendingLabel: string
  success: MutationFeedback
  run: () => Promise<ServiceOrderDetailData>
  syncOnError?: boolean
}

const PRINT_URL_LIFETIME_MS = 60_000

// A manutenção segue o mesmo fluxo na OS de Serviço e na de Orçamento aprovado. A API separa a entrada em execução
// (mudança de status para Em execução) do início da manutenção (evento registrado dentro de Em execução); para o
// usuário as duas formam uma única ação. Se a segunda chamada falhar, a OS fica Em execução e a API passa a oferecer
// "iniciar_manutencao", que conclui a operação.
async function startMaintenanceFlow(order: ServiceOrderDetailData, technicianId?: string) {
  if (order.actions.includes("iniciar_execucao")) await startExecution(order.id)
  return startMaintenance(order.id, technicianId)
}

function confirmCopy(action: ConfirmableAction, order: ServiceOrderDetailData): ConfirmCopy {
  const total = formatCurrency(order.diagnosis.totals.total)
  switch (action) {
    case "enviar_proposta":
      return {
        title: "Enviar orçamento ao cliente?",
        description: <>A OS passará para <strong>{serviceOrderStageLabels.aprovacao}</strong> com o orçamento de <strong>{total}</strong>. Deseja enviar este orçamento ao cliente?</>,
        confirmLabel: "Enviar orçamento",
        pendingLabel: "Enviando…",
        success: { title: "Orçamento registrado", description: "A OS aguarda a aprovação do cliente.", errorTitle: "Orçamento não registrado" },
        run: () => sendProposal(order.id),
      }
    case "reenviar_proposta":
      return {
        title: "Reenviar orçamento ao cliente?",
        description: <>O orçamento atual de <strong>{total}</strong> passa a ser a proposta vigente para aprovação. Deseja reenviar este orçamento ao cliente?</>,
        confirmLabel: "Reenviar orçamento",
        pendingLabel: "Reenviando…",
        success: { title: "Orçamento atualizado", description: "A nova proposta aguarda a aprovação do cliente.", errorTitle: "Orçamento não atualizado" },
        run: () => sendProposal(order.id),
      }
    case "aprovar_orcamento":
      if (order.reapproval.inProgress) {
        const outcome = reapprovalOutcome(order)
        return {
          title: "Registrar aprovação da nova proposta?",
          description: (
            <>
              O valor aprovado passa de <strong>{formatCurrency(order.reapproval.previousValue ?? 0)}</strong> para <strong>{total}</strong> e as alterações pendentes são consolidadas.
              A OS seguirá para <strong>{outcome.stageLabel}</strong> ({outcome.detail}). Os pagamentos já registrados são mantidos.
            </>
          ),
          confirmLabel: "Cliente aprovou",
          pendingLabel: "Registrando…",
          success: { title: "Nova proposta aprovada", description: `A OS seguiu para ${outcome.stageLabel}.`, errorTitle: "Aprovação não registrada" },
          run: () => approveBudget(order.id),
        }
      }
      return {
        title: "Registrar aprovação do cliente?",
        description: <>O valor de <strong>{total}</strong> ficará registrado como aprovado e a OS seguirá para execução.</>,
        confirmLabel: "Cliente aprovou",
        pendingLabel: "Registrando…",
        success: { title: "Aprovação registrada", description: `O valor de ${total} foi registrado como aprovado pelo cliente.`, errorTitle: "Aprovação não registrada" },
        run: () => approveBudget(order.id),
      }
    case "iniciar_manutencao":
      return {
        title: "Iniciar manutenção?",
        description: order.actions.includes("iniciar_execucao")
          ? <>A OS passará para <strong>{serviceOrderStageLabels.execucao}</strong> e a manutenção será registrada como iniciada.</>
          : "A manutenção será registrada como iniciada.",
        confirmLabel: "Iniciar manutenção",
        pendingLabel: "Iniciando…",
        success: { title: "Manutenção iniciada", description: "Finalize o serviço quando o reparo estiver concluído.", errorTitle: "Manutenção não iniciada" },
        run: () => startMaintenanceFlow(order),
        syncOnError: true,
      }
    case "marcar_pronto":
      return {
        title: "Finalizar serviço?",
        description: "A manutenção será concluída e a OS seguirá para Pagamento, onde o saldo é recebido ou, se já quitado, conferido.",
        confirmLabel: "Finalizar serviço",
        pendingLabel: "Finalizando…",
        success: { title: "Serviço finalizado", description: "A OS seguiu para a etapa de pagamento.", errorTitle: "Serviço não finalizado" },
        run: () => markReady(order.id),
      }
    case "entregar":
      return {
        title: "Marcar entrega ao cliente?",
        description: "A OS será finalizada e não aceitará novas operações. Esta ação não pode ser desfeita.",
        confirmLabel: "Marcar entrega",
        pendingLabel: "Finalizando…",
        success: { title: "Entrega registrada", description: "O equipamento foi entregue e a OS foi finalizada.", errorTitle: "Entrega não registrada" },
        run: () => deliverServiceOrder(order.id),
      }
  }
}

// No mobile o ícone fica sobre o rótulo, para as três abas caberem lado a lado sem rolagem horizontal nem rótulos cortados.
const tabTriggerClasses = "inline-flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-b-2 border-transparent px-1.5 py-2 text-center text-xs leading-4 font-medium text-dark-gray-badge transition-colors hover:text-stratus-blue-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stratus-blue-primary data-[state=active]:border-stratus-blue-primary data-[state=active]:font-semibold data-[state=active]:text-stratus-blue-primary min-[640px]:min-h-11 min-[640px]:flex-row min-[640px]:gap-2 min-[640px]:px-2 min-[640px]:text-sm min-[640px]:leading-5"
const tabPanelClasses = "@container/tab flex min-w-0 flex-1 flex-col pt-3 outline-none min-[768px]:pt-4"

export function ServiceOrderDetail() {
  const { id } = useParams<{ id: string }>()
  const { state, reload, mutate, pending } = useServiceOrderDetail(id)
  const { toast } = useToast()
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [serviceToRemove, setServiceToRemove] = useState<ServiceOrderDetailService | null>(null)
  const [tab, setTab] = useState("overview")
  const [printing, setPrinting] = useState(false)
  const [checkingStock, setCheckingStock] = useState(false)
  const canHandlePayments = useCanHandlePayments()
  const isAdmin = useIsAdmin()

  if (state.status === "loading") return <ServiceOrderDetailSkeleton />

  if (state.status === "error") {
    return (
      <div className="flex min-h-full w-full min-w-0 flex-col gap-3 min-[768px]:gap-4">
        <h1 className={cn(formPageTitleClasses, "flex-none")}>Detalhes da OS</h1>
        <div className={cn(detailCardClasses, "grid min-h-[320px] flex-1 place-content-center p-6")}>
          {state.error.status === 404
            ? <ListEmptyState description="A ordem de serviço não existe ou foi removida. Confira o endereço ou volte à lista de OS." icon={FileX} title="OS não encontrada" />
            : <ListErrorState error={state.error} onRetry={reload} />}
        </div>
      </div>
    )
  }

  const order = state.data
  const has = (action: ServiceOrderAction) => order.actions.includes(action)
  const close = () => setDialog(null)

  const run = (operation: () => Promise<ServiceOrderDetailData>, feedback: MutationFeedback, options?: { syncOnError?: boolean }) =>
    mutate(operation, feedback, options)

  const requestMaintenance = () => {
    if (order.technician) setDialog({ kind: "confirm", action: "iniciar_manutencao" })
    else setDialog({ kind: "technician", action: "iniciar_manutencao" })
  }

  const confirmTechnician = (technicianId: string) => {
    if (dialog?.kind !== "technician") return Promise.resolve(false)
    return run(
      () => startMaintenanceFlow(order, technicianId),
      { title: "Manutenção iniciada", description: "Finalize o serviço quando o reparo estiver concluído.", errorTitle: "Manutenção não iniciada" },
      { syncOnError: true },
    )
  }

  // OS de Orçamento que já passou para Em diagnóstico sem laudo registrado (ex.: a mudança de etapa foi gravada e o
  // restante do diagnóstico não): o diagnóstico ainda precisa ser criado, não editado.
  const diagnosisMissing = order.kind === "Orçamento" && order.stage === "diagnostico" && !order.diagnosis.report
  const canCreateDiagnosis = has("iniciar_diagnostico") || (diagnosisMissing && has("atualizar_diagnostico"))

  // O modal só acumula alterações locais; nada é gravado até a confirmação. A API não tem uma operação que grave o
  // diagnóstico inteiro de uma vez, então a confirmação executa, em sequência, as operações já existentes (cada uma
  // aplica suas próprias regras de orçamento e histórico): técnico, remoção e inclusão de serviços e de peças, laudo, observações
  // técnicas e prazo e, na criação, por último, a mudança para Em diagnóstico — a OS só muda de etapa com o diagnóstico
  // completo. Na OS aberta a API associa o técnico na própria mudança de etapa. Se algo falhar no meio, o que já foi
  // gravado sai da lista de pendências do modal, a tela é sincronizada e a confirmação pode ser repetida.
  const saveDiagnosis = (draft: DiagnosisDraft, progress: DiagnosisProgress, mode: "create" | "edit") => {
    const starting = order.stage === "aberta"
    return run(async () => {
      let latest = order
      if (!starting && draft.technicianId) latest = await assignTechnician(order.id, draft.technicianId)
      for (const item of draft.removedServices) {
        latest = await removeServiceOrderService(order.id, item.id)
        progress.onServiceRemoved(item.id)
      }
      for (const item of draft.services) {
        latest = await addServiceOrderService(order.id, item.payload)
        progress.onServiceSaved(item.key)
      }
      for (const item of draft.removedParts) {
        latest = await removeServiceOrderPart(order.id, item.id)
        progress.onPartRemoved(item.id)
      }
      for (const item of draft.parts) {
        latest = await addServiceOrderPart(order.id, item.payload)
        progress.onPartSaved(item.key)
      }
      const reportChanged = draft.report !== latest.diagnosis.report
      const notesChanged = draft.technicalNotes !== latest.diagnosis.technicalNotes
      if (reportChanged || notesChanged || draft.deadline !== undefined) {
        latest = await updateDiagnosis(order.id, {
          ...(reportChanged ? { laudoTecnico: draft.report } : {}),
          ...(notesChanged ? { observacoesTecnicas: draft.technicalNotes } : {}),
          ...(draft.deadline !== undefined ? { prazoAcordado: draft.deadline } : {}),
        })
      }
      return starting ? startDiagnosis(order.id, draft.technicianId) : latest
    },
    mode === "create"
      ? { title: "Diagnóstico criado", description: "A OS está em diagnóstico.", errorTitle: "Diagnóstico não criado" }
      : { title: "Diagnóstico salvo", description: "As alterações foram registradas na OS.", errorTitle: "Diagnóstico não salvo" },
    { syncOnError: true })
  }

  // Mesma estratégia do diagnóstico: a edição executa em sequência as operações existentes (técnico, prazo e, nos
  // itens, remoções, remoções desfeitas e inclusões), e cada uma aplica suas regras de reaprovação na API. Se algo
  // falhar no meio, o que já foi gravado sai das pendências do modal e a confirmação pode ser repetida.
  const saveEdit = (draft: ServiceOrderEditDraft, progress: ItemChangesProgress) => {
    const { items } = draft
    const itemsChanged = items.removedServiceIds.size + items.removedPartIds.size + items.restoredServiceIds.size + items.restoredPartIds.size
      + items.addedServices.length + items.addedParts.length > 0
    return run(async () => {
      let latest = order
      if (draft.details) latest = await updateServiceOrder(order.id, draft.details)
      if (draft.technicianId) latest = await assignTechnician(order.id, draft.technicianId)
      if (draft.deadline !== undefined) latest = await updateDeadline(order.id, draft.deadline)
      for (const id of items.removedServiceIds) {
        latest = await removeServiceOrderService(order.id, id)
        progress.onServiceRemoved(id)
      }
      for (const id of items.removedPartIds) {
        latest = await removeServiceOrderPart(order.id, id)
        progress.onPartRemoved(id)
      }
      for (const id of items.restoredServiceIds) {
        const service = order.diagnosis.services.find((item) => item.id === id)
        if (service) latest = await addServiceOrderService(order.id, restoreServicePayload(service))
        progress.onServiceRestored(id)
      }
      for (const id of items.restoredPartIds) {
        const part = order.diagnosis.parts.find((item) => item.id === id)
        if (part) latest = await addServiceOrderPart(order.id, restorePartPayload(part))
        progress.onPartRestored(id)
      }
      for (const item of items.addedServices) {
        latest = await addServiceOrderService(order.id, item.payload)
        progress.onServiceAdded(item.key)
      }
      for (const item of items.addedParts) {
        latest = await addServiceOrderPart(order.id, item.payload)
        progress.onPartAdded(item.key)
      }
      return latest
    },
    !itemsChanged
      ? { title: "OS atualizada", description: "As alterações foram registradas.", errorTitle: "OS não atualizada" }
      : order.diagnosis.scopeLocked
        ? { title: "Alterações registradas", description: "Se o escopo aprovado mudou, envie a nova proposta ao cliente.", errorTitle: "Alterações não registradas" }
        : { title: "OS atualizada", description: "Os valores da OS foram recalculados.", errorTitle: "Alterações não registradas" },
    { syncOnError: true })
  }

  const refusal = refusalAwaitingDecision(order)
  const paymentsRegistered = order.financial.received > 0 || order.financial.payments.length > 0
  const requestCancel = () => setDialog({ kind: refusal && paymentsRegistered ? "cancelSettlement" : "cancel" })
  // A proposta de um orçamento ainda não aprovado só pode ser enviada se o estoque atual atende às peças do
  // diagnóstico. Na reaprovação as peças podem já ter sido baixadas, então o saldo não serve de comparação.
  const stockAllowsProposal = async () => {
    const parts = requiredOrderParts(order.diagnosis.parts)
    if (order.kind !== "Orçamento" || order.reapproval.inProgress || parts.length === 0) return true
    setCheckingStock(true)
    try {
      const catalog = await listParts()
      const shortages = stockShortages(parts, new Map(catalog.map((part) => [part.id, part.currentStock])))
      if (shortages.length === 0) return true
      toast({ variant: "error", title: "Proposta não enviada", description: `${stockShortageMessage(shortages)} Ajuste as peças do diagnóstico antes de enviar.` })
    } catch (error) {
      toast({ variant: "error", title: "Estoque não consultado", description: apiErrorMessage(toApiError(error)) })
    } finally {
      setCheckingStock(false)
    }
    return false
  }

  // durante a reaprovação a proposta exige o motivo da alteração
  const requestSend = async (action: "enviar_proposta" | "reenviar_proposta") => {
    if (!(await stockAllowsProposal())) return
    setDialog(order.reapproval.inProgress ? { kind: "sendReapproval" } : { kind: "confirm", action })
  }
  const requestCreditRefund = () => setDialog({
    kind: "refund",
    limit: order.financial.creditToReturn,
    suggested: order.financial.creditToReturn,
    context: "O valor recebido está acima do valor aprovado da OS.",
  })

  const removeService = (item: ServiceOrderDetailService) =>
    run(
      () => removeServiceOrderService(order.id, item.id),
      { title: "Serviço removido", description: `${item.name} saiu do orçamento da OS.`, errorTitle: "Serviço não removido" },
    )

  const handlePrint = async () => {
    if (printing) return
    const printWindow = window.open("", "_blank")
    setPrinting(true)
    try {
      const html = await getServiceOrderPrintHtml(order.id)
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }))
      if (printWindow) printWindow.location.replace(url)
      else window.open(url, "_blank")
      window.setTimeout(() => URL.revokeObjectURL(url), PRINT_URL_LIFETIME_MS)
    } catch (error) {
      printWindow?.close()
      toast({ variant: "error", title: "Impressão não gerada", description: apiErrorMessage(toApiError(error)) })
    } finally {
      setPrinting(false)
    }
  }

  const flowAction = (action: ServiceOrderAction, label: string, icon: LucideIcon, tone: ServiceOrderMenuAction["tone"], onSelect: () => void): ServiceOrderMenuAction[] =>
    has(action) ? [{ id: action, label, icon, tone, kind: "flow", onSelect }] : []

  const menuActions: ServiceOrderMenuAction[] = [
    ...(canCreateDiagnosis
      ? [{ id: "iniciar_diagnostico", label: "Iniciar diagnóstico", icon: Search, tone: "indigo", kind: "flow", onSelect: () => setDialog({ kind: "diagnosis", mode: "create" }) } satisfies ServiceOrderMenuAction]
      : []),
    ...flowAction("enviar_proposta", "Enviar ao cliente", Send, "amber", () => void requestSend("enviar_proposta")),
    ...flowAction("aprovar_orcamento", "Cliente aprovou", Check, "greenSecondary", () => setDialog({ kind: "confirm", action: "aprovar_orcamento" })),
    ...flowAction("recusar_orcamento", "Cliente recusou", X, "gray", () => setDialog({ kind: "reject" })),
    // após a recusa de uma reaprovação, só o Admin decide como prosseguir (a API valida o perfil)
    ...(refusal && !isAdmin ? [] : flowAction("reenviar_proposta", refusal || order.reapproval.inProgress ? "Nova proposta" : "Reenviar ao cliente", Send, "amber", () => void requestSend("reenviar_proposta"))),
    ...flowAction("avaliar_viabilidade", "Avaliação técnica", ClipboardPen, "indigo", () => setDialog({ kind: "viability" })),
    ...(isAdmin ? flowAction("manter_proposta_anterior", "Manter anterior", Undo2, "navy", () => setDialog({ kind: "keepPrevious" })) : []),
    // a API oferece "iniciar_execucao" (OS aberta ou orçamento aprovado) ou "iniciar_manutencao" (já Em execução), nunca os dois
    ...flowAction("iniciar_execucao", "Iniciar manutenção", Wrench, "navy", requestMaintenance),
    ...flowAction("iniciar_manutencao", "Iniciar manutenção", Wrench, "navy", requestMaintenance),
    ...flowAction("marcar_pronto", "Finalizar serviço", CircleCheck, "greenSecondary", () => setDialog({ kind: "confirm", action: "marcar_pronto" })),
    // Recebimentos acompanham a OS desde a abertura (ou a aprovação), sem mudar a etapa: fora da etapa Pagamento
    // ficam entre as ações secundárias. Quitada na etapa Pagamento, a ação principal passa a ser a conferência.
    ...(canHandlePayments && has("registrar_pagamento")
      ? [{
        id: "registrar_pagamento",
        label: "Informar pagamento",
        icon: BadgeDollarSign,
        tone: order.stage === "pagamento" ? "pink" : "pinkOutline",
        kind: order.stage === "pagamento" ? "flow" : "secondary",
        onSelect: () => setDialog({ kind: "payment" }),
      } satisfies ServiceOrderMenuAction]
      : []),
    ...(canHandlePayments && has("confirmar_pagamento")
      ? [{ id: "confirmar_pagamento", label: "Revisar pagamento", icon: ClipboardCheck, tone: "pink", kind: "flow", onSelect: () => setDialog({ kind: "paymentReview" }) } satisfies ServiceOrderMenuAction]
      : []),
    // crédito do cliente (nova proposta aprovada com valor menor que o recebido): a OS só avança após a devolução
    ...(isAdmin && has("registrar_reembolso") && order.financial.creditToReturn > 0
      ? [{ id: "registrar_reembolso", label: "Registrar reembolso", icon: RotateCcw, tone: "pink", kind: "flow", onSelect: requestCreditRefund } satisfies ServiceOrderMenuAction]
      : []),
    ...flowAction("entregar", "Marcar entrega", PackageCheck, "oil", () => setDialog({ kind: "confirm", action: "entregar" })),
    // A API oferece "atualizar_diagnostico" a qualquer OS ativa, mas só a de Orçamento tem diagnóstico, e ele só pode
    // ser editado depois de criado (com laudo, a partir de Em diagnóstico).
    ...(order.kind === "Orçamento" && has("atualizar_diagnostico") && order.stage !== "aberta" && !diagnosisMissing
      ? [{ id: "diagnostico", label: "Editar diagnóstico", icon: SquarePen, tone: "indigoOutline", kind: "secondary", onSelect: () => setDialog({ kind: "diagnosis", mode: "edit" }) } satisfies ServiceOrderMenuAction]
      : []),
    // a API oferece "associar_tecnico" a toda OS ativa; a OS finalizada mantém o botão à vista, mas a API recusa
    // qualquer alteração em OS encerrada
    ...(has("associar_tecnico")
      ? [{ id: "editar", label: "Editar OS", icon: SquarePen, tone: "outline", kind: "secondary", onSelect: () => setDialog({ kind: "edit" }) } satisfies ServiceOrderMenuAction]
      : order.stage === "finalizado"
        ? [{ id: "editar", label: "Editar OS", icon: SquarePen, tone: "outline", kind: "secondary", disabledReason: "OS finalizada não pode ser alterada", onSelect: () => undefined } satisfies ServiceOrderMenuAction]
        : []),
    ...(has("imprimir")
      ? [{ id: "imprimir", label: printing ? "Gerando impressão…" : "Imprimir OS", icon: Printer, tone: "regal", kind: "secondary", onSelect: () => void handlePrint() } satisfies ServiceOrderMenuAction]
      : []),
    ...(has("cancelar")
      ? [{ id: "cancelar", label: "Cancelar OS", icon: FileX, tone: "danger", kind: "cancel", onSelect: requestCancel } satisfies ServiceOrderMenuAction]
      : []),
  ]

  const confirm = dialog?.kind === "confirm" ? confirmCopy(dialog.action, order) : null
  const busy = pending || printing || checkingStock
  // Na OS de Orçamento, antes do envio da proposta os itens são definidos no diagnóstico (sem cobrança); depois
  // dele, a edição da OS inclui serviços e peças com a decisão de cobrança e as regras de nova aprovação.
  const editItems = has("adicionar_servico") && (order.kind === "Serviço" || order.proposals.length > 0)

  return (
    // A rota ocupa a altura da viewport (handle `fitViewport`): a página preenche a área principal e o card das abas
    // cresce até o limite inferior. No desktop a página fica fixa: só a coluna de detalhes rola, e o painel de ações
    // ocupa a altura disponível ao lado dela, alinhado ao primeiro card, sem acompanhar a rolagem.
    <div className="flex min-h-full w-full min-w-0 flex-col gap-3 min-[768px]:gap-4 min-[1280px]:h-full min-[1280px]:min-h-0">
      <h1 className={cn(formPageTitleClasses, "flex-none")}>Detalhes da OS</h1>

      <div className="flex min-w-0 flex-1 flex-col gap-3 min-[768px]:gap-4 min-[1280px]:grid min-[1280px]:min-h-0 min-[1280px]:grid-cols-[minmax(0,1fr)_220px]">
        {/* p-1/-m-1: a rolagem recorta o que passa da caixa; a folga preserva a sombra dos cards e o anel de foco. */}
        <div className={cn(formScrollbarClasses, "flex min-w-0 flex-1 flex-col gap-3 min-[1280px]:-m-1 min-[1280px]:min-h-0 min-[1280px]:overflow-y-auto min-[1280px]:overscroll-contain min-[1280px]:p-1 min-[1280px]:pr-2")}>
          <ServiceOrderDetailHeader
            flowActions={<ServiceOrderFlowActions actions={menuActions} className="min-[1280px]:hidden" disabled={busy} />}
            menu={<ServiceOrderMoreActions actions={menuActions} className="min-[1280px]:hidden" disabled={busy} />}
            order={order}
          />
          <ServiceOrderTimeline className="flex-none" order={order} />
          <ServiceOrderReapprovalPanel className="flex-none" isAdmin={isAdmin} order={order} />

          <Tabs.Root className={cn(detailCardClasses, "flex flex-1 flex-col px-3 pb-3 min-[768px]:px-5 min-[768px]:pb-4")} onValueChange={setTab} value={tab}>
            <Tabs.List aria-label="Informações da OS" className="flex flex-none border-b-[0.8px] border-light-gray-badge">
              <Tabs.Trigger className={tabTriggerClasses} value="overview">
                <ClipboardList aria-hidden="true" className="flex-none" size={16} />
                Visão Geral
              </Tabs.Trigger>
              <Tabs.Trigger className={tabTriggerClasses} value="diagnosis">
                {order.kind === "Orçamento"
                  ? <Stethoscope aria-hidden="true" className="flex-none" size={16} />
                  : <Wrench aria-hidden="true" className="flex-none" size={16} />}
                {itemsTabLabel(order)}
              </Tabs.Trigger>
              <Tabs.Trigger className={tabTriggerClasses} value="history">
                <History aria-hidden="true" className="flex-none" size={16} />
                Histórico
              </Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content className={tabPanelClasses} value="overview">
              <ServiceOrderOverviewTab order={order} />
            </Tabs.Content>
            <Tabs.Content className={tabPanelClasses} value="diagnosis">
              <ServiceOrderDiagnosisTab
                canRemoveServices={has("remover_servico") && !order.diagnosis.scopeLocked}
                onRemoveService={setServiceToRemove}
                order={order}
                removeDisabled={busy}
              />
            </Tabs.Content>
            <Tabs.Content className={tabPanelClasses} value="history">
              <ListEmptyState description="O histórico de alterações da OS estará disponível em breve." icon={History} title="Em breve" />
            </Tabs.Content>
          </Tabs.Root>
        </div>

        <ServiceOrderActionsPanel actions={menuActions} className="hidden min-[1280px]:flex" disabled={busy} />
      </div>

      {confirm && (
        <ConfirmDialog
          confirmLabel={confirm.confirmLabel}
          description={confirm.description}
          onCancel={close}
          onConfirm={() => void run(confirm.run, confirm.success, { syncOnError: confirm.syncOnError }).then((done) => { if (done) close() })}
          open
          pending={pending}
          pendingLabel={confirm.pendingLabel}
          title={confirm.title}
        />
      )}

      {serviceToRemove && (
        <ConfirmDialog
          confirmLabel="Remover serviço"
          description={<>O serviço <strong>{serviceToRemove.name}</strong> será removido da OS <strong>{order.code}</strong>. Deseja realmente excluí-lo?</>}
          onCancel={() => setServiceToRemove(null)}
          onConfirm={() => void removeService(serviceToRemove).then((done) => { if (done) setServiceToRemove(null) })}
          open
          pending={pending}
          pendingLabel="Removendo…"
          title="Remover serviço da OS?"
          tone="danger"
        />
      )}

      <ServiceOrderTechnicianDialog
        confirmLabel="Iniciar manutenção"
        onClose={() => setDialog((current) => current?.kind === "technician" ? null : current)}
        onConfirm={confirmTechnician}
        open={dialog?.kind === "technician"}
        pending={pending}
        pendingLabel="Iniciando…"
        title="Definir técnico responsável"
      />

      <ServiceOrderReasonDialog
        confirmLabel="Registrar recusa"
        description={order.reapproval.inProgress
          ? "A OS permanece aguardando aprovação e não retoma o fluxo. Depois, um administrador decide se reenvia uma nova proposta, continua com a proposta anterior (com a confirmação técnica) ou cancela a OS."
          : "A OS permanece em Ag. aprovação e não avança para execução. Depois, você pode editar o orçamento e reenviá-lo, ou cancelar a OS."}
        onClose={close}
        onConfirm={(reason) => run(
          () => rejectBudget(order.id, reason),
          { title: "Recusa registrada", description: "A OS permanece aguardando aprovação do orçamento.", errorTitle: "Recusa não registrada" },
        )}
        open={dialog?.kind === "reject"}
        pending={pending}
        pendingLabel="Registrando…"
        reasonLabel="Motivo da recusa"
        title="Registrar recusa do cliente?"
      />

      <ServiceOrderReasonDialog
        confirmLabel="Cancelar OS"
        description={(
          <>
            A OS <strong>{order.code}</strong> será cancelada e não poderá voltar ao fluxo. Peças já baixadas retornam ao estoque e a venda em aberto da OS é cancelada.
            {(order.stage === "pagamento" || order.stage === "entrega") && " Nas etapas de pagamento e entrega, somente administradores podem cancelar."} OS com pagamento registrado só pode ser cancelada após a recusa de uma proposta, com a apuração dos valores.
          </>
        )}
        onClose={close}
        onConfirm={(reason) => run(
          () => cancelServiceOrder(order.id, reason),
          { title: "OS cancelada", description: `A ${order.code} foi encerrada e não voltará ao fluxo.`, errorTitle: "OS não cancelada" },
        )}
        open={dialog?.kind === "cancel"}
        pending={pending}
        pendingLabel="Cancelando…"
        reasonLabel="Motivo do cancelamento"
        title="Cancelar ordem de serviço?"
        tone="danger"
      />

      <ServiceOrderReasonDialog
        confirmLabel="Enviar proposta"
        description={(
          <>
            A nova proposta de <strong>{formatCurrency(order.reapproval.newValue)}</strong> (valor aprovado anterior: {formatCurrency(order.reapproval.previousValue ?? 0)}) será registrada como uma nova versão,
            preservando as anteriores. {refusal ? "A recusa da versão anterior fica registrada com a decisão de reenviar." : "A OS aguarda a decisão do cliente."}
          </>
        )}
        onClose={close}
        onConfirm={(reason) => run(
          () => sendProposal(order.id, reason),
          { title: "Proposta registrada", description: "A nova versão aguarda a aprovação do cliente.", errorTitle: "Proposta não registrada" },
        )}
        open={dialog?.kind === "sendReapproval"}
        pending={pending}
        pendingLabel="Enviando…"
        reasonLabel="Motivo da alteração"
        title="Enviar nova proposta ao cliente?"
      />

      <ServiceOrderViabilityDialog
        onClose={close}
        onConfirm={(viable, justification) => run(
          () => evaluateViability(order.id, viable, justification),
          { title: "Avaliação registrada", description: viable ? "O Admin pode continuar com a proposta anterior." : "Renegocie a proposta ou cancele a OS.", errorTitle: "Avaliação não registrada" },
        )}
        open={dialog?.kind === "viability"}
        pending={pending}
      />

      <ServiceOrderKeepPreviousDialog
        onClose={close}
        onConfirm={(note) => run(
          () => keepPreviousProposal(order.id, note),
          { title: "Proposta anterior mantida", description: "A OS retomou a etapa operacional com o valor aprovado anteriormente.", errorTitle: "Decisão não registrada" },
        )}
        open={dialog?.kind === "keepPrevious"}
        pending={pending}
        previousValue={order.reapproval.previousValue ?? order.diagnosis.totals.approved ?? 0}
      />

      <ServiceOrderCancelSettlementDialog
        code={order.code}
        onClose={close}
        onConfirm={({ reason, retained, justification }) => run(
          () => cancelServiceOrder(order.id, reason, { valorRetido: retained, justificativa: justification }),
          { title: "OS cancelada", description: `A ${order.code} foi encerrada com a apuração registrada.`, errorTitle: "OS não cancelada" },
        )}
        onRequestRefund={(excess) => setDialog({
          kind: "refund",
          limit: order.financial.received,
          suggested: excess,
          context: "Devolução do valor recebido que excede o apurado como devido no cancelamento.",
          returnTo: "cancelSettlement",
        })}
        open={dialog?.kind === "cancelSettlement"}
        pending={pending}
        received={order.financial.received}
        refunded={order.financial.refunded}
      />

      {dialog?.kind === "refund" && (
        <ServiceOrderRefundDialog
          context={dialog.context}
          limit={dialog.limit}
          onClose={() => setDialog(dialog.returnTo ? { kind: dialog.returnTo } : null)}
          onConfirm={(submission) => run(
            () => registerServiceOrderRefund(order.id, submission),
            { title: "Reembolso registrado", description: "A devolução foi registrada à parte; os pagamentos originais foram mantidos.", errorTitle: "Reembolso não registrado" },
          )}
          open
          pending={pending}
          suggested={dialog.suggested}
        />
      )}

      {dialog?.kind === "edit" && (
        <ServiceOrderEditModal
          onOpenChange={(open) => { if (!open) close() }}
          onSubmit={saveEdit}
          open
          order={order}
          pending={pending}
          showItems={editItems}
        />
      )}
      {dialog?.kind === "diagnosis" && (
        <ServiceOrderDiagnosisModal
          mode={dialog.mode}
          onOpenChange={(open) => { if (!open) close() }}
          onSubmit={(draft, progress) => saveDiagnosis(draft, progress, dialog.mode)}
          open
          order={order}
          pending={pending}
        />
      )}

      {dialog?.kind === "payment" && (
        <PaymentModal
          defaultAmount={order.financial.balance}
          description={`Registre um recebimento da ${order.code}. Pagamentos parciais são permitidos e não alteram a etapa da OS.`}
          history={order.financial.payments}
          mode="register"
          onOpenChange={(open) => { if (!open) close() }}
          onSubmit={(submission) => run(
            () => registerServiceOrderPayment(order.id, submission),
            { title: "Pagamento registrado", description: `O recebimento foi lançado na ${order.code}.`, errorTitle: "Pagamento não registrado" },
          )}
          open
          pending={pending}
          summary={{ total: order.financial.total, paid: order.financial.received, balance: order.financial.balance }}
          totalLabel={order.financial.productsValue > 0 ? "Valor da OS e produtos" : "Valor da OS"}
        />
      )}

      {dialog?.kind === "paymentReview" && (
        <PaymentModal
          description={`Confira os recebimentos da ${order.code}. Confirmar libera a entrega sem registrar um novo pagamento.`}
          history={order.financial.payments}
          mode="review"
          onConfirm={() => run(
            () => confirmServiceOrderPayment(order.id),
            { title: "Pagamento conferido", description: "A OS está aguardando a entrega ao cliente.", errorTitle: "Pagamento não conferido" },
          )}
          onOpenChange={(open) => { if (!open) close() }}
          open
          pending={pending}
          summary={{ total: order.financial.total, paid: order.financial.received, balance: order.financial.balance }}
          totalLabel={order.financial.productsValue > 0 ? "Valor da OS e produtos" : "Valor da OS"}
        />
      )}
    </div>
  )
}
