import type { PaymentRecord } from "./payment"

export type ServiceOrderKind = "Orçamento" | "Serviço"

// Status de apresentação usados pelos dados simulados da Home.
export type ServiceOrderStatus =
  | "Aberta"
  | "Em execução"
  | "Ag. peça"
  | "Ag. aprovação"
  | "Pagamento"
  | "Finalizado"

// Etapa do fluxo calculada pela API a partir do status da OS (campo `status.etapa`).
export const SERVICE_ORDER_STAGES = [
  "aberta",
  "diagnostico",
  "aprovacao",
  // aprovação excepcional da OS de Serviço após alterar o escopo/valor já acordado
  "reaprovacao",
  "aguardando_execucao",
  "execucao",
  "pagamento",
  "entrega",
  "finalizado",
  "cancelado",
] as const

export type ServiceOrderStage = (typeof SERVICE_ORDER_STAGES)[number]

export interface ServiceOrder {
  id: string
  code: string
  // posição na sequência automática; nulo para códigos personalizados
  number: number | null
  createdAt: string
  client: string
  // usados apenas na busca da listagem
  clientDocument: string | null
  clientPhones: string[]
  equipment: string | null
  kind: ServiceOrderKind
  stage: ServiceOrderStage | null
  statusName: string
  technician: string | null
  deadline: string | null
  value: number | null
}

// Ações devolvidas pela API em `acoes.disponiveis`; a validação real é refeita em cada endpoint.
export const SERVICE_ORDER_ACTIONS = [
  "cancelar",
  "associar_tecnico",
  "atualizar_diagnostico",
  "imprimir",
  "adicionar_servico",
  "atualizar_servico",
  "remover_servico",
  "adicionar_peca",
  "remover_peca",
  "iniciar_diagnostico",
  "iniciar_execucao",
  "enviar_proposta",
  "reenviar_proposta",
  "editar_orcamento",
  "aprovar_orcamento",
  "recusar_orcamento",
  "iniciar_manutencao",
  "marcar_pronto",
  "registrar_pagamento",
  "confirmar_pagamento",
  "entregar",
  "avaliar_viabilidade",
  "manter_proposta_anterior",
  "registrar_reembolso",
] as const

export type ServiceOrderAction = (typeof SERVICE_ORDER_ACTIONS)[number]

export type BudgetSituation = "pendente" | "enviado" | "aprovado" | "recusado"

// Situação do item frente ao escopo aprovado: alterações após a aprovação ficam pendentes até a decisão do cliente.
export type ServiceOrderItemSituation = "vigente" | "inclusao_pendente" | "remocao_pendente"

export type ProposalSituation = "enviada" | "aprovada" | "recusada" | "substituida"

export type RefusalDecision = "reenviar" | "cancelar" | "manter_anterior"

export interface PersonRef {
  id: string
  name: string
}

export interface ServiceOrderDetailService {
  id: string
  serviceTypeId: number
  name: string
  description: string | null
  unitPrice: number
  quantity: number
  total: number
  situation: ServiceOrderItemSituation
}

export interface ServiceOrderDetailPart {
  id: string
  partId: string
  name: string
  code: string | null
  quantity: number
  unitPrice: number
  total: number
  charged: boolean
  justification: string | null
  registeredPrice: number | null
  situation: ServiceOrderItemSituation
}

export interface ServiceOrderHistoryEntry {
  id: string
  event: string
  date: string
  // etapa em que a OS ficou com o evento; nula para status fora do fluxo mapeado
  stage: ServiceOrderStage | null
}

export interface ServiceOrderProposalItem {
  name: string
  quantity: number
  total: number
  situation: ServiceOrderItemSituation
  charged: boolean
}

export interface ServiceOrderProposal {
  id: string
  version: number
  situation: ProposalSituation
  reapproval: boolean
  total: number
  previousTotal: number | null
  services: ServiceOrderProposalItem[]
  parts: ServiceOrderProposalItem[]
  reason: string | null
  sentAt: string
  sentBy: PersonRef | null
  decidedAt: string | null
  decidedBy: PersonRef | null
  refusalReason: string | null
  refusalDecision: RefusalDecision | null
  refusalDecisionNote: string | null
  viability: { viable: boolean, justification: string, evaluatedBy: PersonRef | null, date: string } | null
}

export interface ServiceOrderReapproval {
  inProgress: boolean
  returnStage: { name: string, stage: ServiceOrderStage | null } | null
  previousValue: number | null
  newValue: number
  difference: number
  pendingItems: number
}

export interface ServiceOrderRefund {
  id: string
  method: string
  amount: number
  reason: string
  user: PersonRef | null
  date: string
}

export interface ServiceOrderClientAddress {
  street: string | null
  number: string | null
  complement: string | null
  district: string | null
  city: string | null
  state: string | null
  zipCode: string | null
}

export interface ServiceOrderDetail {
  id: string
  code: string
  number: number | null
  openedAt: string
  kind: ServiceOrderKind
  stage: ServiceOrderStage | null
  statusName: string
  deadline: string | null
  pickupDeadline: string | null
  completedAt: string | null
  deliveredAt: string | null
  canceledAt: string | null
  cancelReason: string | null
  technician: PersonRef | null
  openedBy: PersonRef
  problem: string | null
  internalNotes: string | null
  client: {
    id: string
    name: string
    personType: "F" | "J" | null
    document: string | null
    phone: string | null
    secondaryPhone: string | null
    email: string | null
    address: ServiceOrderClientAddress
  }
  equipment: {
    id: string
    type: string
    brand: string | null
    model: string | null
    color: string | null
    serial: string | null
    accessories: string | null
  }
  diagnosis: {
    report: string | null
    technicalNotes: string | null
    budgetSituation: BudgetSituation | null
    itemsEditable: boolean
    // escopo já acordado com o cliente: incluir itens cobrados ou remover itens exige nova aprovação
    scopeLocked: boolean
    services: ServiceOrderDetailService[]
    parts: ServiceOrderDetailPart[]
    totals: {
      labor: number
      parts: number
      total: number
      quoted: number | null
      approved: number | null
      paid: number
      due: number
      balance: number
    }
  }
  sale: { id: string, code: string } | null
  // situação financeira calculada pela API a partir dos pagamentos da venda da OS
  financial: {
    orderValue: number
    productsValue: number
    total: number
    received: number
    balance: number
    refunded: number
    // recebido acima do valor devido (ex.: nova proposta aprovada com valor menor): precisa ser devolvido
    creditToReturn: number
    payments: PaymentRecord[]
    refunds: ServiceOrderRefund[]
  }
  reapproval: ServiceOrderReapproval
  // versões da proposta, da mais recente para a mais antiga
  proposals: ServiceOrderProposal[]
  history: ServiceOrderHistoryEntry[]
  actions: ServiceOrderAction[]
}

