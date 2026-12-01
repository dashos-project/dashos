import { z } from "zod"
import type { Service } from "../types/service"
import { getAllPages, patchResource, postResource } from "./http/api-client"

export interface CreateServicePayload {
  nome: string
  descricao: string
  precoBase?: number | null
  prazoEstimadoHoras?: number | null
  garantiaDias?: number | null
}

export type UpdateServicePayload = Partial<CreateServicePayload> & { ativo?: boolean }

const optionalText = z.string().nullish().transform((value) => value?.trim() || null)

const optionalInteger = z.number().int().nullish().transform((value) => value ?? null)

// o Prisma serializa colunas Decimal como string
const decimal = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value, ctx) => {
    if (value === null || value === undefined) return null
    const parsed = typeof value === "number" ? value : Number(value)
    if (Number.isFinite(parsed)) return parsed
    ctx.addIssue({ code: "custom", message: "Valor decimal inválido." })
    return z.NEVER
  })

const serviceSchema = z
  .object({
    id: z.number().int().positive(),
    nome: z.string(),
    descricao: optionalText,
    precoBase: decimal,
    prazoEstimadoHoras: optionalInteger,
    garantiaDias: optionalInteger,
    ativo: z.boolean(),
    quantidadeOs: z.number().int().nonnegative().nullish(),
  })
  .transform((service): Service => ({
    id: service.id,
    name: service.nome,
    description: service.descricao,
    basePrice: service.precoBase,
    warrantyDays: service.garantiaDias,
    estimatedHours: service.prazoEstimadoHoras,
    active: service.ativo,
    serviceOrderCount: service.quantidadeOs ?? null,
  }))

const serviceResponseSchema = z.object({ tipoServico: serviceSchema }).transform(({ tipoServico }) => tipoServico)

export function listServices(signal?: AbortSignal) {
  return getAllPages("/tipos-servico", serviceSchema, signal)
}

export function createService(payload: CreateServicePayload) {
  return postResource("/tipos-servico", payload, serviceResponseSchema)
}

export function updateService(id: number, payload: UpdateServicePayload) {
  return patchResource(`/tipos-servico/${id}`, payload, serviceResponseSchema)
}
