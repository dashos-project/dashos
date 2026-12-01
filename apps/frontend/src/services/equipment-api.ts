import { z } from "zod"
import type { Equipment, EquipmentTypeItem } from "../types/equipment"
import { getAllPages, getResource, patchResource, postResource } from "./http/api-client"

export interface CreateEquipmentPayload {
  clienteId: string
  tipoEquipId: number
  nome?: string | null
  marca?: string | null
  modelo?: string | null
  cor?: string | null
  serieImei?: string | null
  codigoEtiqueta?: string | null
}

export type UpdateEquipmentPayload = Partial<Omit<CreateEquipmentPayload, "clienteId">> & {
  ativo?: boolean
}

const optionalText = z.string().nullish().transform((value) => value?.trim() || null)

const equipmentTypeSchema = z.object({
  id: z.number().int().positive(),
  descricao: z.string(),
})

const equipmentSchema = z
  .object({
    id: z.uuid(),
    clienteId: z.uuid(),
    tipoEquipId: z.number().int().positive(),
    nome: optionalText,
    marca: optionalText,
    modelo: optionalText,
    cor: optionalText,
    serieImei: optionalText,
    codigoEtiqueta: optionalText,
    ativo: z.boolean(),
    dtCadastro: z.string().nullish(),
    dtAtualizacao: z.string().nullish(),
    tipoEquipamento: equipmentTypeSchema.nullish(),
    cliente: z.object({ id: z.uuid(), nome: z.string() }).nullish(),
  })
  .transform((item): Equipment => ({
    id: item.id,
    code: item.codigoEtiqueta ?? "",
    name: item.nome ?? "",
    type: item.tipoEquipamento?.descricao ?? "Equipamento",
    typeId: item.tipoEquipId,
    serialOrImei: item.serieImei,
    clientId: item.clienteId,
    clientName: item.cliente?.nome,
    brand: item.marca ?? "",
    model: item.modelo ?? "",
    color: item.cor ?? "",
    active: item.ativo,
  }))

const nextTagResponseSchema = z.object({ codigo: z.string() }).transform(({ codigo }) => codigo)

const equipmentTypeResponseSchema = z
  .object({ tipoEquipamento: equipmentTypeSchema })
  .transform(({ tipoEquipamento }) => tipoEquipamento)

const equipmentResponseSchema = z
  .object({ equipamento: equipmentSchema })
  .transform(({ equipamento }) => equipamento)

export function listEquipments(signal?: AbortSignal) {
  return getAllPages("/equipamentos", equipmentSchema, signal)
}

export function listEquipmentTypes(signal?: AbortSignal): Promise<EquipmentTypeItem[]> {
  return getAllPages("/tipos-equipamento", equipmentTypeSchema, signal)
}

export function createEquipmentType(descricao: string): Promise<EquipmentTypeItem> {
  return postResource("/tipos-equipamento", { descricao }, equipmentTypeResponseSchema)
}

// apenas sugestão: a etiqueta só é reservada quando o equipamento é criado
export function getNextEquipmentTag(signal?: AbortSignal) {
  return getResource("/equipamentos/proxima-etiqueta", nextTagResponseSchema, { signal })
}

export function createEquipment(payload: CreateEquipmentPayload) {
  return postResource("/equipamentos", payload, equipmentResponseSchema)
}

export function updateEquipment(id: string, payload: UpdateEquipmentPayload) {
  return patchResource(`/equipamentos/${id}`, payload, equipmentResponseSchema)
}
