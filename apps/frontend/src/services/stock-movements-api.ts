import { z } from "zod"
import type { MovementSort, MovementType, StockItemKind, StockMovement } from "../types/stock"
import { getResource, postResource } from "./http/api-client"

const nullableMoney = z.union([z.string(), z.number()]).nullish().transform((value) => (value === null || value === undefined ? null : Number(value)))
const itemRefSchema = z.object({ id: z.uuid(), cod: z.string().nullish(), nome: z.string() })

const movementTypeSchema = z
  .object({
    id: z.number().int(),
    nome: z.string(),
    sentido: z.enum(["E", "S"]),
    desc: z.string().nullish(),
    manual: z.boolean(),
  })
  .transform((type): MovementType => ({
    id: type.id,
    name: type.nome,
    direction: type.sentido === "E" ? "in" : "out",
    description: type.desc?.trim() || null,
    manual: type.manual,
  }))

const movementSchema = z
  .object({
    id: z.uuid(),
    quantidade: z.number().int(),
    custoUnitario: nullableMoney,
    custoTotal: nullableMoney,
    obs: z.string().nullish(),
    dtMovimentacao: z.string(),
    tipoMovimentacao: z.object({ id: z.number().int(), nome: z.string(), tipo: z.string() }),
    peca: itemRefSchema.nullish(),
    produto: itemRefSchema.nullish(),
    fornecedor: z.object({ id: z.uuid(), nomeFantasia: z.string() }).nullish(),
    usuario: z.object({ id: z.uuid(), nomeCompleto: z.string() }),
    os: z.object({ id: z.uuid(), codigo: z.string().nullish(), numero: z.coerce.number().nullish() }).nullish(),
    venda: z.object({ id: z.uuid(), numero: z.coerce.number().int() }).nullish(),
  })
  .refine((movement) => Boolean(movement.peca) !== Boolean(movement.produto), "A movimentação deve ter exatamente um item.")
  .transform((movement): StockMovement => {
    const kind: StockItemKind = movement.peca ? "part" : "product"
    const item = movement.peca ?? movement.produto
    return {
      id: movement.id,
      item: { kind, id: item?.id ?? "", code: item?.cod?.trim() || null, name: item?.nome ?? "" },
      type: {
        id: movement.tipoMovimentacao.id,
        name: movement.tipoMovimentacao.nome,
        direction: movement.tipoMovimentacao.tipo.trim().toUpperCase() === "S" ? "out" : "in",
      },
      quantity: movement.quantidade,
      unitCost: movement.custoUnitario,
      totalCost: movement.custoTotal ?? 0,
      supplier: movement.fornecedor ? { id: movement.fornecedor.id, name: movement.fornecedor.nomeFantasia } : null,
      user: { id: movement.usuario.id, name: movement.usuario.nomeCompleto },
      serviceOrder: movement.os
        ? { id: movement.os.id, code: movement.os.codigo?.trim() || (movement.os.numero ? `OS-${movement.os.numero}` : "OS") }
        : null,
      sale: movement.venda ? { id: movement.venda.id, number: movement.venda.numero } : null,
      notes: movement.obs?.trim() || null,
      date: movement.dtMovimentacao,
    }
  })

export function listMovementTypes(signal?: AbortSignal) {
  return getResource("/movimentacoes-estoque/tipos", z.object({ itens: z.array(movementTypeSchema) }), { signal }).then(({ itens }) => itens)
}

export interface StockMovementListParams {
  page: number
  limit: number
  search?: string
  itemKind?: StockItemKind
  itemId?: string
  // ids de tb_tipo_movimentacao (tipo de movimentação e origem são filtros sobre os tipos)
  typeIds?: readonly number[]
  from?: string
  to?: string
  sort: MovementSort
}

export interface StockMovementPage {
  items: StockMovement[]
  total: number
}

const itemKindParam: Record<StockItemKind, string> = { part: "peca", product: "produto" }

export function listStockMovements(params: StockMovementListParams, signal?: AbortSignal): Promise<StockMovementPage> {
  const query = new URLSearchParams({
    pagina: String(params.page),
    limite: String(params.limit),
    ordem: params.sort === "date-asc" ? "data_asc" : "data_desc",
  })
  const search = params.search?.trim()
  if (search) query.set("busca", search)
  if (params.itemKind) query.set("tipoItem", itemKindParam[params.itemKind])
  if (params.itemId && params.itemKind) query.set(params.itemKind === "part" ? "pecaId" : "produtoId", params.itemId)
  if (params.typeIds && params.typeIds.length > 0) query.set("tipoMovimentacaoId", params.typeIds.join(","))
  if (params.from) query.set("dataInicio", params.from)
  if (params.to) query.set("dataFim", params.to)

  const schema = z.object({ itens: z.array(movementSchema), total: z.number().int().nonnegative() })
  return getResource(`/movimentacoes-estoque?${query.toString()}`, schema, { signal }).then(({ itens, total }) => ({ items: itens, total }))
}

export interface CreateStockMovementPayload {
  tipoMovimentacaoId: number
  pecaId?: string
  produtoId?: string
  quantidade: number
  custoUnitario?: number
  atualizarPrecoCusto?: boolean
  fornecedorId?: string | null
  obs?: string | null
  dtMovimentacao?: string
}

export function createStockMovement(payload: CreateStockMovementPayload) {
  return postResource("/movimentacoes-estoque", payload, z.object({ movimentacao: movementSchema }).transform(({ movimentacao }) => movimentacao))
}
