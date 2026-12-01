import { z } from "zod"
import {
  SERVICE_ORDER_ACTIONS,
  SERVICE_ORDER_STAGES,
  type ServiceOrder,
  type ServiceOrderAction,
  type ServiceOrderDetail,
  type ServiceOrderKind,
  type ServiceOrderProposal,
} from "../types/service-order"
import type { PaymentSubmission } from "../types/payment"
import { toPaymentRequestBody, type PaymentRequestBody } from "./payment-request"
import { deleteResource, getAllPages, getResource, getText, patchResource, postResource } from "./http/api-client"

// ids de tb_tipo_os; a API não expõe uma rota para listar os tipos de OS
export const SERVICE_ORDER_TYPE_IDS = {
  Serviço: 1,
  Orçamento: 2,
} as const satisfies Record<ServiceOrderKind, number>

export interface CreateServiceOrderItemPayload {
  tipoServicoId: number
  quantidade: number
}

export interface CreateServiceOrderPayload {
  // omitido: a API atribui o próximo código da sequência
  codigo?: string
  clienteId: string
  equipamentoId: string
  tipoOsId: number
  acessorios: string | null
  problema: string
  observacoes: string | null
  prazoAcordado: string | null
  tecnicoId: string | null
  servicos: CreateServiceOrderItemPayload[]
  // sinal opcional (somente OS de Serviço), gravado na venda da OS na mesma transação da criação
  entrada?: PaymentRequestBody
}


const createdServiceOrderSchema = z
  .object({
    os: z.object({
      id: z.uuid(),
      codigo: z.string(),
      numero: z.number().int().nullable(),
    }),
  })
  .transform(({ os }) => ({ id: os.id, code: os.codigo, number: os.numero }))

export type CreatedServiceOrder = z.output<typeof createdServiceOrderSchema>

const nextCodeResponseSchema = z.object({ codigo: z.string() }).transform(({ codigo }) => codigo)

// apenas sugestão: o código só é reservado quando a OS é criada
export function getNextServiceOrderCode(signal?: AbortSignal) {
  return getResource("/ordens-servico/proximo-codigo", nextCodeResponseSchema, { signal })
}

export function createServiceOrder(payload: CreateServiceOrderPayload) {
  return postResource("/ordens-servico", payload, createdServiceOrderSchema)
}

// o Prisma serializa colunas Decimal como string
const decimal = z.union([z.string(), z.number()]).transform((value, ctx) => {
  const parsed = typeof value === "number" ? value : Number(value)
  if (Number.isFinite(parsed)) return parsed
  ctx.addIssue({ code: "custom", message: "Valor decimal inválido." })
  return z.NEVER
})

const serviceOrderListItemSchema = z
  .object({
    id: z.uuid(),
    codigo: z.string(),
    numero: z.number().int().nullable(),
    dataCriacao: z.string(),
    tipo: z.object({ exigeOrcamento: z.boolean() }),
    status: z.object({
      nome: z.string(),
      // etapa desconhecida (status fora do fluxo mapeado pela API) chega como null
      etapa: z.enum(SERVICE_ORDER_STAGES).nullable().catch(null),
    }),
    cliente: z.object({ nome: z.string(), cpfCnpj: z.string().nullish(), tel1: z.string().nullish(), tel2: z.string().nullish() }),
    equipamento: z.object({ marca: z.string().nullable(), modelo: z.string().nullable() }),
    tecnico: z.object({ nomeCompleto: z.string() }).nullable(),
    prazo: z.string().nullable(),
    valorTotal: decimal,
  })
  .transform((os): ServiceOrder => {
    const closed = os.status.etapa === "finalizado" || os.status.etapa === "cancelado"
    return {
      id: os.id,
      code: os.codigo,
      number: os.numero,
      createdAt: os.dataCriacao,
      client: os.cliente.nome,
      clientDocument: os.cliente.cpfCnpj ?? null,
      clientPhones: [os.cliente.tel1, os.cliente.tel2].filter((phone): phone is string => Boolean(phone)),
      equipment: [os.equipamento.marca, os.equipamento.modelo].filter(Boolean).join(" ") || null,
      kind: os.tipo.exigeOrcamento ? "Orçamento" : "Serviço",
      stage: os.status.etapa,
      statusName: os.status.nome,
      technician: os.tecnico?.nomeCompleto ?? null,
      deadline: os.prazo,
      // valorTotal começa em zero e só é formado quando serviços e peças são lançados
      value: os.valorTotal === 0 && !closed ? null : os.valorTotal,
    }
  })

export function listServiceOrders(signal?: AbortSignal) {
  return getAllPages("/ordens-servico", serviceOrderListItemSchema, signal)
}

export function listEquipmentServiceOrders(equipmentId: string, signal?: AbortSignal) {
  return getAllPages(`/ordens-servico?equipamentoId=${encodeURIComponent(equipmentId)}`, serviceOrderListItemSchema, signal)
}

const optionalText = z.string().nullish().transform((value) => value?.trim() || null)
const optionalDecimal = decimal.nullish().transform((value) => value ?? null)
const person = z.object({ id: z.uuid(), nomeCompleto: z.string() }).transform((user) => ({ id: user.id, name: user.nomeCompleto }))
const isAction = (value: string): value is ServiceOrderAction => (SERVICE_ORDER_ACTIONS as readonly string[]).includes(value)
const stage = z.enum(SERVICE_ORDER_STAGES).nullable().catch(null)
const itemSituation = z.enum(["vigente", "inclusao_pendente", "remocao_pendente"]).catch("vigente")
const proposalItem = z
  .object({ nome: z.string(), quantidade: decimal, valorTotal: decimal, situacao: itemSituation, cobrado: z.boolean().optional() })
  .transform((item) => ({ name: item.nome, quantity: item.quantidade, total: item.valorTotal, situation: item.situacao, charged: item.cobrado ?? true }))

const proposalSchema = z
  .object({
    id: z.uuid(),
    versao: z.number().int(),
    situacao: z.enum(["enviada", "aprovada", "recusada", "substituida"]),
    reaprovacao: z.boolean(),
    valorTotal: decimal,
    valorAnterior: optionalDecimal,
    itens: z.object({ servicos: z.array(proposalItem).catch([]), pecas: z.array(proposalItem).catch([]) }).catch({ servicos: [], pecas: [] }),
    motivo: optionalText,
    dataEnvio: z.string(),
    enviadaPor: person.nullable(),
    dataDecisao: z.string().nullable(),
    decididaPor: person.nullable(),
    motivoRecusa: optionalText,
    decisaoRecusa: z.enum(["reenviar", "cancelar", "manter_anterior"]).nullable().catch(null),
    decisaoObservacao: optionalText,
    viabilidade: z.object({ viavel: z.boolean(), justificativa: z.string(), avaliadaPor: person.nullable(), data: z.string() }).nullable(),
  })
  .transform((proposal): ServiceOrderProposal => ({
    id: proposal.id,
    version: proposal.versao,
    situation: proposal.situacao,
    reapproval: proposal.reaprovacao,
    total: proposal.valorTotal,
    previousTotal: proposal.valorAnterior,
    services: proposal.itens.servicos,
    parts: proposal.itens.pecas,
    reason: proposal.motivo,
    sentAt: proposal.dataEnvio,
    sentBy: proposal.enviadaPor,
    decidedAt: proposal.dataDecisao,
    decidedBy: proposal.decididaPor,
    refusalReason: proposal.motivoRecusa,
    refusalDecision: proposal.decisaoRecusa,
    refusalDecisionNote: proposal.decisaoObservacao,
    viability: proposal.viabilidade
      ? { viable: proposal.viabilidade.viavel, justification: proposal.viabilidade.justificativa, evaluatedBy: proposal.viabilidade.avaliadaPor, date: proposal.viabilidade.data }
      : null,
  }))

const serviceOrderDetailSchema = z
  .object({
    os: z.object({
      id: z.uuid(),
      codigo: z.string(),
      numero: z.number().int().nullable(),
      dataCriacao: z.string(),
      tipo: z.object({ exigeOrcamento: z.boolean() }),
      status: z.object({ nome: z.string(), etapa: stage }),
      prazo: z.string().nullable(),
      prazoRetirada: z.string().nullable(),
      dataConclusao: z.string().nullable(),
      dataRetirada: z.string().nullable(),
      dataCancelamento: z.string().nullable(),
      motivoCancelamento: optionalText,
    }),
    visaoGeral: z.object({
      tecnico: person.nullable(),
      abertaPor: person,
      problema: optionalText,
      observacoesInternas: optionalText,
      cliente: z.object({
        id: z.uuid(),
        nome: z.string(),
        tipo: z.enum(["F", "J"]).nullable().catch(null),
        cpfCnpj: optionalText,
        telefone: optionalText,
        telefone2: optionalText,
        email: optionalText,
        endereco: z.object({
          logradouro: optionalText,
          numero: optionalText,
          complemento: optionalText,
          bairro: optionalText,
          cidade: optionalText,
          estado: optionalText,
          cep: optionalText,
        }),
      }),
      equipamento: z.object({
        id: z.uuid(),
        tipo: z.string(),
        marca: optionalText,
        modelo: optionalText,
        cor: optionalText,
        serieImei: optionalText,
        acessorios: optionalText,
      }),
    }),
    diagnostico: z.object({
      laudoTecnico: optionalText,
      observacoesTecnicas: optionalText,
      situacaoOrcamento: z.enum(["pendente", "enviado", "aprovado", "recusado"]).nullable().catch(null),
      itensEditaveis: z.boolean(),
      escopoAprovado: z.boolean().catch(false),
      servicos: z.array(z.object({
        id: z.uuid(),
        tipoServicoId: z.number().int(),
        nome: z.string(),
        descricao: optionalText,
        valorUni: decimal,
        quantidade: z.number().int(),
        valorTotal: decimal,
        situacao: itemSituation,
      })),
      pecas: z.array(z.object({
        id: z.uuid(),
        pecaId: z.uuid(),
        nome: z.string(),
        cod: optionalText,
        quantidade: decimal,
        valorUnitarioCobrado: decimal,
        valorTotal: decimal,
        cobrado: z.boolean().catch(true),
        justificativa: optionalText,
        precoVendaCadastrado: optionalDecimal,
        situacao: itemSituation,
      })),
      totais: z.object({
        maoDeObra: decimal,
        pecas: decimal,
        total: decimal,
        orcado: optionalDecimal,
        aprovado: optionalDecimal,
        pago: decimal,
        devido: decimal,
        saldo: decimal,
      }),
    }),
    venda: z.object({ id: z.uuid(), codigo: z.string() }).nullable(),
    financeiro: z.object({
      valorOs: decimal,
      valorProdutos: decimal,
      total: decimal,
      recebido: decimal,
      saldo: decimal,
      reembolsado: decimal.catch(0),
      creditoADevolver: decimal.catch(0),
      reembolsos: z.array(z.object({
        id: z.uuid(),
        formaPagamento: z.object({ nome: z.string() }),
        valor: decimal,
        motivo: z.string(),
        usuario: person.nullable(),
        data: z.string(),
      })).catch([]),
      pagamentos: z.array(z.object({
        id: z.uuid(),
        formaPagamento: z.object({ nome: z.string() }),
        valido: z.boolean(),
        valor: decimal,
        valorRecebido: decimal,
        troco: decimal,
        parcelas: z.number().int(),
        data: z.string(),
      })),
    }),
    reaprovacao: z.object({
      emAndamento: z.boolean(),
      etapaRetorno: z.object({ nome: z.string(), etapa: stage }).nullable(),
      valorAnterior: optionalDecimal,
      // nulos fora de um ciclo de reaprovação
      valorNovo: optionalDecimal,
      diferenca: optionalDecimal,
      itensPendentes: z.number().int(),
    }),
    propostas: z.array(proposalSchema),
    historico: z.array(z.object({ id: z.uuid(), evento: z.string(), data: z.string(), status: z.object({ etapa: stage }).nullish() })),
    acoes: z.object({ disponiveis: z.array(z.string()) }),
  })
  .transform(({ os, visaoGeral, diagnostico, venda, financeiro, reaprovacao, propostas, historico, acoes }): ServiceOrderDetail => ({
    id: os.id,
    code: os.codigo,
    number: os.numero,
    openedAt: os.dataCriacao,
    kind: os.tipo.exigeOrcamento ? "Orçamento" : "Serviço",
    stage: os.status.etapa,
    statusName: os.status.nome,
    deadline: os.prazo,
    pickupDeadline: os.prazoRetirada,
    completedAt: os.dataConclusao,
    deliveredAt: os.dataRetirada,
    canceledAt: os.dataCancelamento,
    cancelReason: os.motivoCancelamento,
    technician: visaoGeral.tecnico,
    openedBy: visaoGeral.abertaPor,
    problem: visaoGeral.problema,
    internalNotes: visaoGeral.observacoesInternas,
    client: {
      id: visaoGeral.cliente.id,
      name: visaoGeral.cliente.nome,
      personType: visaoGeral.cliente.tipo,
      document: visaoGeral.cliente.cpfCnpj,
      phone: visaoGeral.cliente.telefone,
      secondaryPhone: visaoGeral.cliente.telefone2,
      email: visaoGeral.cliente.email,
      address: {
        street: visaoGeral.cliente.endereco.logradouro,
        number: visaoGeral.cliente.endereco.numero,
        complement: visaoGeral.cliente.endereco.complemento,
        district: visaoGeral.cliente.endereco.bairro,
        city: visaoGeral.cliente.endereco.cidade,
        state: visaoGeral.cliente.endereco.estado,
        zipCode: visaoGeral.cliente.endereco.cep,
      },
    },
    equipment: {
      id: visaoGeral.equipamento.id,
      type: visaoGeral.equipamento.tipo,
      brand: visaoGeral.equipamento.marca,
      model: visaoGeral.equipamento.modelo,
      color: visaoGeral.equipamento.cor,
      serial: visaoGeral.equipamento.serieImei,
      accessories: visaoGeral.equipamento.acessorios,
    },
    diagnosis: {
      report: diagnostico.laudoTecnico,
      technicalNotes: diagnostico.observacoesTecnicas,
      budgetSituation: diagnostico.situacaoOrcamento,
      itemsEditable: diagnostico.itensEditaveis,
      scopeLocked: diagnostico.escopoAprovado,
      services: diagnostico.servicos.map((item) => ({
        id: item.id,
        serviceTypeId: item.tipoServicoId,
        name: item.nome,
        description: item.descricao,
        unitPrice: item.valorUni,
        quantity: item.quantidade,
        total: item.valorTotal,
        situation: item.situacao,
      })),
      parts: diagnostico.pecas.map((item) => ({
        id: item.id,
        partId: item.pecaId,
        name: item.nome,
        code: item.cod,
        quantity: item.quantidade,
        unitPrice: item.valorUnitarioCobrado,
        total: item.valorTotal,
        charged: item.cobrado,
        justification: item.justificativa,
        registeredPrice: item.precoVendaCadastrado,
        situation: item.situacao,
      })),
      totals: {
        labor: diagnostico.totais.maoDeObra,
        parts: diagnostico.totais.pecas,
        total: diagnostico.totais.total,
        quoted: diagnostico.totais.orcado,
        approved: diagnostico.totais.aprovado,
        paid: diagnostico.totais.pago,
        due: diagnostico.totais.devido,
        balance: diagnostico.totais.saldo,
      },
    },
    sale: venda ? { id: venda.id, code: venda.codigo } : null,
    financial: {
      orderValue: financeiro.valorOs,
      productsValue: financeiro.valorProdutos,
      total: financeiro.total,
      received: financeiro.recebido,
      balance: financeiro.saldo,
      refunded: financeiro.reembolsado,
      creditToReturn: financeiro.creditoADevolver,
      refunds: financeiro.reembolsos.map((refund) => ({
        id: refund.id,
        method: refund.formaPagamento.nome,
        amount: refund.valor,
        reason: refund.motivo,
        user: refund.usuario,
        date: refund.data,
      })),
      payments: financeiro.pagamentos.map((payment) => ({
        id: payment.id,
        method: payment.formaPagamento.nome,
        amount: payment.valor,
        received: payment.valorRecebido,
        change: payment.troco,
        installments: payment.parcelas,
        date: payment.data,
        valid: payment.valido,
      })),
    },
    reapproval: {
      inProgress: reaprovacao.emAndamento,
      returnStage: reaprovacao.etapaRetorno ? { name: reaprovacao.etapaRetorno.nome, stage: reaprovacao.etapaRetorno.etapa } : null,
      previousValue: reaprovacao.valorAnterior,
      newValue: reaprovacao.valorNovo ?? diagnostico.totais.total,
      difference: reaprovacao.diferenca ?? 0,
      pendingItems: reaprovacao.itensPendentes,
    },
    proposals: propostas,
    history: historico.map((entry) => ({ id: entry.id, event: entry.evento, date: entry.data, stage: entry.status?.etapa ?? null })),
    actions: acoes.disponiveis.filter(isAction),
  }))

const orderPath = (id: string, suffix = "") => `/ordens-servico/${encodeURIComponent(id)}${suffix}`

const command = (id: string, suffix: string, body: object = {}) => postResource(orderPath(id, suffix), body, serviceOrderDetailSchema)

export function getServiceOrder(id: string, signal?: AbortSignal) {
  return getResource(orderPath(id), serviceOrderDetailSchema, { signal })
}

export function startDiagnosis(id: string, technicianId?: string) {
  return command(id, "/iniciar-diagnostico", technicianId ? { tecnicoId: technicianId } : {})
}

// `prazoAcordado` (instante ISO) só é aceito na OS de Orçamento: o prazo combinado após o diagnóstico
export function updateDiagnosis(id: string, changes: { laudoTecnico?: string | null, observacoesTecnicas?: string | null, prazoAcordado?: string | null }) {
  return patchResource(orderPath(id, "/diagnostico"), changes, serviceOrderDetailSchema)
}

export interface ServiceOrderUpdatePayload {
  clienteId?: string
  equipamentoId?: string
  problema?: string
  acessorios?: string | null
  observacoes?: string | null
}

// dados de identificação da OS ativa; campos ausentes não são alterados
export function updateServiceOrder(id: string, payload: ServiceOrderUpdatePayload) {
  return patchResource(orderPath(id), payload, serviceOrderDetailSchema)
}

// prazo de entrega em qualquer tipo de OS ativa (instante ISO; null remove o prazo)
export function updateDeadline(id: string, prazoAcordado: string | null) {
  return patchResource(orderPath(id, "/prazo"), { prazoAcordado }, serviceOrderDetailSchema)
}

export function addServiceOrderService(id: string, payload: { tipoServicoId: number, quantidade: number, valorUni?: number }) {
  return command(id, "/servicos", payload)
}

export function removeServiceOrderService(id: string, itemId: string) {
  return deleteResource(orderPath(id, `/servicos/${encodeURIComponent(itemId)}`), serviceOrderDetailSchema)
}

export function assignTechnician(id: string, technicianId: string) {
  return command(id, "/tecnico", { tecnicoId: technicianId })
}

// A API não envia mensagens: grava uma notificação "pendente" para uma futura integração de comunicação.
// `motivo` é exigido pela API quando a proposta altera um escopo já aprovado (reaprovação).
export function sendProposal(id: string, motivo?: string) {
  return command(id, "/enviar-proposta", { canal: "whatsapp", ...(motivo ? { motivo } : {}) })
}

// `valorUnitario` ausente: a API usa o preço de venda cadastrado. Valor informado manualmente exige justificativa.
export interface AddServiceOrderPartPayload {
  pecaId: string
  quantidade: number
  cobrar: boolean
  valorUnitario?: number
  justificativa?: string
  // peça sem cobrança que muda o escopo já aprovado e também aguarda a aprovação do cliente
  exigeAprovacao?: boolean
}

export function addServiceOrderPart(id: string, payload: AddServiceOrderPartPayload) {
  return command(id, "/pecas", payload)
}

export function removeServiceOrderPart(id: string, lineId: string) {
  return deleteResource(orderPath(id, `/pecas/${encodeURIComponent(lineId)}`), serviceOrderDetailSchema)
}

// avaliação técnica após a recusa: o escopo aprovado anteriormente continua viável sem os itens recusados?
export function evaluateViability(id: string, viavel: boolean, justificativa: string) {
  return command(id, "/viabilidade-tecnica", { viavel, justificativa })
}

export function keepPreviousProposal(id: string, observacao?: string) {
  return command(id, "/manter-proposta-anterior", observacao ? { observacao } : {})
}

// devolução ao cliente, registrada à parte: os pagamentos originais não são alterados
export function registerServiceOrderRefund(id: string, payload: { formaPagamentoId: number, valor: number, motivo: string }) {
  return command(id, "/reembolsos", payload)
}

export function approveBudget(id: string) {
  return command(id, "/aprovar-orcamento")
}

export function rejectBudget(id: string, motivo: string) {
  return command(id, "/recusar-orcamento", { motivo })
}

export function startExecution(id: string) {
  return command(id, "/iniciar-execucao")
}

export function startMaintenance(id: string, technicianId?: string) {
  return command(id, "/iniciar-manutencao", technicianId ? { tecnicoId: technicianId } : {})
}

export function markReady(id: string) {
  return command(id, "/marcar-pronto")
}

export function registerServiceOrderPayment(id: string, submission: PaymentSubmission) {
  return command(id, "/pagamentos", toPaymentRequestBody(submission))
}

// conferência da OS já quitada: libera a entrega sem gerar um novo recebimento
export function confirmServiceOrderPayment(id: string) {
  return command(id, "/confirmar-pagamento")
}

export function deliverServiceOrder(id: string) {
  return command(id, "/entregar")
}

// OS com pagamentos só é cancelada após a recusa de uma proposta, com a apuração do valor devido pelo cliente
export function cancelServiceOrder(id: string, motivo: string, apuracao?: { valorRetido: number, justificativa: string }) {
  return command(id, "/cancelar", { motivo, ...(apuracao ? { apuracao } : {}) })
}

export function getServiceOrderPrintHtml(id: string) {
  return getText(orderPath(id, "/impressao"))
}
