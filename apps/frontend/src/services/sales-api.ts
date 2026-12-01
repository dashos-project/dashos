import { z } from "zod"
import type { PaymentSubmission } from "../types/payment"
import { toPaymentRequestBody } from "./payment-request"
import type { SaleDetail, SaleListItem, SaleSort, SaleStatus, SaleType, SalesSummary } from "../types/sale"
import { sumMoney } from "../utils/money"
import { deleteResource, getAllPages, getResource, patchResource, postResource } from "./http/api-client"

export interface ListSalesParams {
  pagina?: number
  limite?: number
  busca?: string
  status?: SaleStatus
  tipo?: SaleType
  clienteId?: string
  dataInicio?: string
  dataFim?: string
  ordem?: SaleSort
}

// valores aceitos pelo parâmetro `ordem` de GET /vendas
const sortParam = {
  "date-desc": "data_desc",
  "date-asc": "data_asc",
  "number-desc": "numero_desc",
  "number-asc": "numero_asc",
  "total-desc": "total_desc",
  "total-asc": "total_asc",
  "client-asc": "cliente_asc",
  "client-desc": "cliente_desc",
} satisfies Record<SaleSort, string>

export interface ListSalesResult {
  itens: SaleListItem[]
  total: number
  pagina: number
  limite: number
}

const optionalText = z.string().nullish().transform((v) => v?.trim() || null)

const saleListItemSchema = z
  .object({
    id: z.uuid(),
    codigo: z.string(),
    numero: z.coerce.string(),
    tipo: z.enum(["A", "O"]),
    status: z.enum(["aberta", "finalizada", "cancelada"]),
    data: z.string(),
    cliente: z
      .object({
        id: z.uuid(),
        nome: z.string(),
      })
      .nullish(),
    vendedor: z.object({
      id: z.uuid(),
      nomeCompleto: z.string(),
    }),
    os: z
      .object({
        id: z.uuid(),
        numero: z.coerce.string().nullish(),
      })
      .nullish(),
    quantidadeProdutos: z.coerce.number(),
    valorSubtotal: z.coerce.number(),
    descontoTotal: z.coerce.number(),
    valorTotal: z.coerce.number(),
  })
  .transform((item): SaleListItem => ({
    id: item.id,
    code: item.codigo,
    number: item.numero,
    type: item.tipo,
    status: item.status,
    date: item.data,
    client: item.cliente ? { id: item.cliente.id, name: item.cliente.nome } : null,
    seller: { id: item.vendedor.id, fullName: item.vendedor.nomeCompleto },
    os: item.os ? { id: item.os.id, number: item.os.numero || null } : null,
    productCount: item.quantidadeProdutos,
    subtotal: item.valorSubtotal,
    discountTotal: item.descontoTotal,
    total: item.valorTotal,
  }))

const listSalesResponseSchema = z.object({
  itens: z.array(saleListItemSchema),
  total: z.coerce.number(),
  pagina: z.coerce.number(),
  limite: z.coerce.number(),
})

const saleDetailSchema = z
  .object({
    venda: z.object({
      id: z.uuid(),
      codigo: z.string(),
      numero: z.coerce.string(),
      tipo: z.enum(["A", "O"]),
      status: z.enum(["aberta", "finalizada", "cancelada"]),
      data: z.string(),
      observacoes: optionalText,
      dataCancelamento: optionalText,
      motivoCancelamento: optionalText,
      cliente: z
        .object({
          id: z.uuid(),
          nome: z.string(),
          cpfCnpj: optionalText,
          tel1: optionalText,
          email: optionalText,
        })
        .nullish(),
      vendedor: z.object({
        id: z.uuid(),
        nomeCompleto: z.string(),
      }),
      os: z
        .object({
          id: z.uuid(),
          codigo: optionalText,
        })
        .nullish(),
    }),
    produtos: z.array(
      z.object({
        id: z.uuid(),
        produtoId: z.uuid(),
        nome: z.string(),
        cod: z.string(),
        quantidade: z.coerce.number(),
        valorUnitario: z.coerce.number(),
        valorTotal: z.coerce.number(),
      }),
    ),
    pagamentos: z.array(
      z.object({
        id: z.uuid(),
        formaPagamento: z.object({ id: z.coerce.number(), nome: z.string() }),
        status: z.object({
          id: z.coerce.number(),
          nome: z.string(),
        }),
        caixaId: optionalText,
        valorPago: z.coerce.number(),
        troco: z.coerce.number(),
        parcelas: z.coerce.number(),
        data: z.string(),
      }),
    ),
    totais: z.object({
      os: z.coerce.number(),
      produtos: z.coerce.number(),
      subtotal: z.coerce.number(),
      desconto: z.coerce.number(),
      total: z.coerce.number(),
      pago: z.coerce.number(),
      saldo: z.coerce.number(),
    }),
    acoes: z.object({
      editavel: z.boolean(),
      podeRegistrarPagamento: z.boolean(),
      podeCancelar: z.boolean(),
    }),
  })
  .transform((res): SaleDetail => ({
    sale: {
      id: res.venda.id,
      code: res.venda.codigo,
      number: res.venda.numero,
      type: res.venda.tipo,
      status: res.venda.status,
      date: res.venda.data,
      observations: res.venda.observacoes,
      cancellationDate: res.venda.dataCancelamento,
      cancellationReason: res.venda.motivoCancelamento,
      client: res.venda.cliente
        ? {
            id: res.venda.cliente.id,
            name: res.venda.cliente.nome,
            cpfCnpj: res.venda.cliente.cpfCnpj,
            phone: res.venda.cliente.tel1,
            email: res.venda.cliente.email,
          }
        : null,
      seller: {
        id: res.venda.vendedor.id,
        fullName: res.venda.vendedor.nomeCompleto,
      },
      os: res.venda.os ? { id: res.venda.os.id, code: res.venda.os.codigo } : null,
    },
    products: res.produtos.map((p) => ({
      id: p.id,
      productId: p.produtoId,
      name: p.nome,
      code: p.cod,
      quantity: p.quantidade,
      unitPrice: p.valorUnitario,
      totalPrice: p.valorTotal,
    })),
    payments: res.pagamentos.map((pay) => ({
      id: pay.id,
      paymentMethod: pay.formaPagamento.nome,
      status: {
        id: pay.status.id,
        name: pay.status.nome,
      },
      cashBoxId: pay.caixaId,
      amountPaid: pay.valorPago,
      change: pay.troco,
      installments: pay.parcelas,
      date: pay.data,
    })),
    totals: {
      os: res.totais.os,
      products: res.totais.produtos,
      subtotal: res.totais.subtotal,
      discount: res.totais.desconto,
      total: res.totais.total,
      paid: res.totais.pago,
      balance: res.totais.saldo,
    },
    actions: {
      editable: res.acoes.editavel,
      canRegisterPayment: res.acoes.podeRegistrarPagamento,
      canCancel: res.acoes.podeCancelar,
    },
  }))

function salesQuery(params: ListSalesParams) {
  const query = new URLSearchParams()
  if (params.pagina) query.set("pagina", String(params.pagina))
  if (params.limite) query.set("limite", String(params.limite))
  if (params.busca) query.set("busca", params.busca)
  if (params.status) query.set("status", params.status)
  if (params.tipo) query.set("tipo", params.tipo)
  if (params.clienteId) query.set("clienteId", params.clienteId)
  if (params.dataInicio) query.set("dataInicio", params.dataInicio)
  if (params.dataFim) query.set("dataFim", params.dataFim)
  if (params.ordem) query.set("ordem", sortParam[params.ordem])
  return query
}

export function listSales(params: ListSalesParams = {}, signal?: AbortSignal): Promise<ListSalesResult> {
  const queryString = salesQuery(params).toString()
  const path = queryString ? `/vendas?${queryString}` : "/vendas"

  return getResource(path, listSalesResponseSchema, { signal })
}

export type SalesSummaryFilters = Pick<ListSalesParams, "tipo" | "dataInicio" | "dataFim">

function countSales(filters: SalesSummaryFilters, status: SaleStatus, signal?: AbortSignal) {
  return listSales({ ...filters, status, pagina: 1, limite: 1 }, signal).then((result) => result.total)
}

function listFinalizedSales(filters: SalesSummaryFilters, signal?: AbortSignal) {
  const finalizedQuery = salesQuery({ ...filters, status: "finalizada" }).toString()
  return getAllPages(`/vendas?${finalizedQuery}`, saleListItemSchema, signal)
}

// A API não tem um endpoint de resumo: as contagens vêm do `total` da listagem filtrada por status e o faturamento
// soma o valor total de todas as vendas finalizadas (preço praticado na venda), percorrendo as páginas.
export async function getSalesSummary(filters: SalesSummaryFilters, signal?: AbortSignal): Promise<SalesSummary> {
  const [finalized, open, canceled] = await Promise.all([
    listFinalizedSales(filters, signal),
    countSales(filters, "aberta", signal),
    countSales(filters, "cancelada", signal),
  ])
  return {
    finalized: finalized.length,
    revenue: sumMoney(finalized.map((sale) => sale.total)),
    open,
    canceled,
  }
}

// Mesmo critério do indicador "Faturamento" da listagem de vendas.
export async function getSalesRevenue(filters: SalesSummaryFilters, signal?: AbortSignal) {
  const finalized = await listFinalizedSales(filters, signal)
  return sumMoney(finalized.map((sale) => sale.total))
}

export function getSale(id: string, signal?: AbortSignal): Promise<SaleDetail> {
  return getResource(`/vendas/${id}`, saleDetailSchema, { signal })
}

export interface CreateSaleProductPayload {
  produtoId: string
  quantidade: number
  valorUnitario: number
}

export interface CreateSalePayload {
  clienteId: string | null
  observacoes: string | null
  produtos: CreateSaleProductPayload[]
}

export interface AddSaleProductPayload {
  produtoId: string
  quantidade: number
  valorUnitario?: number
}

const createdSaleSchema = z.object({ venda: z.object({ id: z.uuid() }) })

export async function createSale(payload: CreateSalePayload): Promise<string> {
  const response = await postResource("/vendas", payload, createdSaleSchema)
  return response.venda.id
}

export async function addSaleProduct(saleId: string, payload: AddSaleProductPayload): Promise<SaleDetail> {
  const body: Record<string, unknown> = {
    produtoId: payload.produtoId,
    quantidade: payload.quantidade,
  }
  if (payload.valorUnitario !== undefined) {
    body.valorUnitario = payload.valorUnitario
  }
  return postResource(`/vendas/${saleId}/produtos`, body, saleDetailSchema)
}

export function removeSaleProduct(saleId: string, lineId: string): Promise<SaleDetail> {
  return deleteResource(`/vendas/${saleId}/produtos/${lineId}`, saleDetailSchema)
}

export interface ApplySaleDiscountPayload {
  descontoTotal: number
}

export interface CancelSalePayload {
  motivo: string
}

export function applySaleDiscount(saleId: string, payload: ApplySaleDiscountPayload): Promise<SaleDetail> {
  return patchResource(`/vendas/${saleId}/desconto`, payload, saleDetailSchema)
}

export function registerSalePayment(saleId: string, submission: PaymentSubmission): Promise<SaleDetail> {
  return postResource(`/vendas/${saleId}/pagamentos`, toPaymentRequestBody(submission), saleDetailSchema)
}

export function cancelSale(saleId: string, payload: CancelSalePayload): Promise<SaleDetail> {
  return postResource(`/vendas/${saleId}/cancelar`, payload, saleDetailSchema)
}
