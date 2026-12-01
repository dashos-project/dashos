import { z } from "zod"
import type { StockItem, StockItemKind, StockItemSort, StockLevel, StockSummary } from "../types/stock"
import { getAllPages, getResource, patchResource, postResource } from "./http/api-client"

const resourcePath: Record<StockItemKind, string> = { part: "/pecas", product: "/produtos" }

const levelParam: Record<StockLevel, string> = { normal: "normal", low: "baixo", out: "sem_estoque" }

const sortParam: Record<StockItemSort, string> = {
  "name-asc": "nome_asc",
  "name-desc": "nome_desc",
  "code-asc": "codigo_asc",
  "code-desc": "codigo_desc",
  "stock-asc": "estoque_asc",
  "stock-desc": "estoque_desc",
}

const nullableText = z.string().nullish().transform((value) => value?.trim() || null)
// Decimal(12,2) chega como string; null precisa ser preservado antes da coerção (que transformaria null em 0)
const nullableMoney = z.union([z.string(), z.number()]).nullish().transform((value) => (value === null || value === undefined ? null : Number(value)))

const apiItemSchema = z.object({
  id: z.uuid(),
  cod: nullableText,
  nome: z.string(),
  desc: nullableText,
  marcaCompativel: nullableText.optional(),
  modeloCompativel: nullableText.optional(),
  categoria: nullableText.optional(),
  precoCusto: nullableMoney,
  precoVenda: nullableMoney,
  estoqueAtual: z.coerce.number().int(),
  estoqueMinimo: z.coerce.number().int(),
  localizacao: nullableText,
  ativo: z.boolean(),
  dtCriacao: z.string(),
  fornecedor: z.object({ id: z.uuid(), nomeFantasia: z.string() }).nullish(),
})

function itemSchemaFor(kind: StockItemKind) {
  return apiItemSchema.transform((item): StockItem => ({
    id: item.id,
    kind,
    code: item.cod,
    name: item.nome,
    description: item.desc,
    brand: item.marcaCompativel ?? null,
    model: item.modeloCompativel ?? null,
    category: item.categoria ?? null,
    supplier: item.fornecedor ? { id: item.fornecedor.id, name: item.fornecedor.nomeFantasia } : null,
    costPrice: item.precoCusto,
    salePrice: item.precoVenda,
    currentStock: item.estoqueAtual,
    minimumStock: item.estoqueMinimo,
    location: item.localizacao,
    active: item.ativo,
    createdAt: item.dtCriacao,
  }))
}

const itemSchemas = { part: itemSchemaFor("part"), product: itemSchemaFor("product") }

const responseSchemas = {
  part: z.object({ peca: itemSchemas.part }).transform(({ peca }) => peca),
  product: z.object({ produto: itemSchemas.product }).transform(({ produto }) => produto),
}

const summarySchema = z
  .object({
    resumo: z.object({
      total: z.number().int(),
      disponiveis: z.number().int(),
      semEstoque: z.number().int(),
      estoqueBaixo: z.number().int(),
      unidades: z.number().int(),
      custoTotal: z.coerce.number(),
      itensSemCusto: z.number().int(),
      valorVenda: z.coerce.number(),
      itensSemPreco: z.number().int(),
    }),
  })
  .transform(({ resumo }): StockSummary => ({
    total: resumo.total,
    available: resumo.disponiveis,
    outOfStock: resumo.semEstoque,
    lowStock: resumo.estoqueBaixo,
    units: resumo.unidades,
    totalCost: resumo.custoTotal,
    itemsWithoutCost: resumo.itensSemCusto,
    saleValue: resumo.valorVenda,
    itemsWithoutPrice: resumo.itensSemPreco,
  }))

const nextCodeSchema = z.object({ codigo: z.string().min(1) }).transform(({ codigo }) => codigo)

export interface StockItemListParams {
  page: number
  limit: number
  search?: string
  // undefined: ativos e inativos
  active?: boolean
  levels?: readonly StockLevel[]
  sort: StockItemSort
}

export interface StockItemPage {
  items: StockItem[]
  total: number
}

export function listStockItems(kind: StockItemKind, params: StockItemListParams, signal?: AbortSignal): Promise<StockItemPage> {
  const query = new URLSearchParams({ pagina: String(params.page), limite: String(params.limit), ordem: sortParam[params.sort] })
  const search = params.search?.trim()
  if (search) query.set("busca", search)
  if (params.active !== undefined) query.set("ativo", String(params.active))
  if (params.levels && params.levels.length > 0) query.set("situacaoEstoque", params.levels.map((level) => levelParam[level]).join(","))

  const schema = z.object({ itens: z.array(itemSchemas[kind]), total: z.number().int().nonnegative() })
  return getResource(`${resourcePath[kind]}?${query.toString()}`, schema, { signal }).then(({ itens, total }) => ({ items: itens, total }))
}

// opções dos seletores de item (movimentação): o catálogo inteiro do tipo, em páginas de 100
export function listAllStockItems(kind: StockItemKind, signal?: AbortSignal) {
  return getAllPages(`${resourcePath[kind]}?ordem=nome_asc`, itemSchemas[kind], signal)
}

export function getStockItem(kind: StockItemKind, id: string, signal?: AbortSignal) {
  return getResource(`${resourcePath[kind]}/${id}`, responseSchemas[kind], { signal })
}

export function getStockSummary(kind: StockItemKind, signal?: AbortSignal) {
  return getResource(`${resourcePath[kind]}/resumo`, summarySchema, { signal })
}

// apenas sugestão: o código só é reservado quando o item é criado
export function getNextStockCode(kind: StockItemKind, signal?: AbortSignal) {
  return getResource(`${resourcePath[kind]}/proximo-codigo`, nextCodeSchema, { signal })
}

export interface StockItemPayload {
  cod: string
  nome: string
  desc: string | null
  marcaCompativel?: string | null
  modeloCompativel?: string | null
  categoria?: string | null
  fornecedorId: string | null
  precoCusto: number | null
  precoVenda: number | null
  estoqueMinimo: number
  localizacao: string | null
}

export type CreateStockItemPayload = StockItemPayload & { estoqueInicial?: number }

export type UpdateStockItemPayload = Partial<StockItemPayload> & { ativo?: boolean }

export function createStockItem(kind: StockItemKind, payload: CreateStockItemPayload) {
  return postResource(resourcePath[kind], payload, responseSchemas[kind])
}

export function updateStockItem(kind: StockItemKind, id: string, payload: UpdateStockItemPayload) {
  return patchResource(`${resourcePath[kind]}/${id}`, payload, responseSchemas[kind])
}
