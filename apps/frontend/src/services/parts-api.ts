import { z } from "zod"
import type { PartOption } from "../types/part"
import { getAllPages } from "./http/api-client"

const partOptionSchema = z
  .object({
    id: z.uuid(),
    cod: z.string().nullish(),
    nome: z.string(),
    precoVenda: z.coerce.number().nullable(),
    estoqueAtual: z.coerce.number(),
    ativo: z.boolean(),
  })
  .transform((part): PartOption => ({
    id: part.id,
    code: part.cod?.trim() || null,
    name: part.nome,
    salePrice: part.precoVenda,
    currentStock: part.estoqueAtual,
    active: part.ativo,
  }))

export function listParts(signal?: AbortSignal) {
  return getAllPages("/pecas", partOptionSchema, signal)
}
