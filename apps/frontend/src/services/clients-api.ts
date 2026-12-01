import { z } from "zod"
import type { Client } from "../types/client"
import { getAllPages, patchResource, postResource } from "./http/api-client"

export interface CreateClientPayload {
  nome: string
  tipo: "F" | "J"
  cpfCnpj: string | null
  tel1: string | null
  tel2: string | null
  email: string | null
  obs: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
}

export type UpdateClientPayload = Partial<CreateClientPayload> & { ativo?: boolean }

const optionalText = z.string().nullish().transform((value) => value?.trim() || null)

const document = z
  .string()
  .nullish()
  .transform((value) => value?.trim() || null)
  .pipe(z.string().regex(/^\d+$/).nullable())

const clientSchema = z
  .object({
    id: z.uuid(),
    nome: z.string(),
    tipo: z.enum(["F", "J"]),
    cpfCnpj: document,
    tel1: optionalText,
    tel2: optionalText,
    email: optionalText,
    obs: optionalText,
    ativo: z.boolean(),
    logradouro: optionalText,
    numero: optionalText,
    complemento: optionalText,
    bairro: optionalText,
    cidade: optionalText,
    estado: optionalText,
    cep: optionalText,
    quantidadeOs: z.number().int().nonnegative().nullish(),
  })
  .transform((client): Client => ({
    id: client.id,
    name: client.nome,
    personType: client.tipo === "F" ? "PF" : "PJ",
    document: client.cpfCnpj,
    primaryPhone: client.tel1,
    secondaryPhone: client.tel2,
    email: client.email,
    notes: client.obs,
    active: client.ativo,
    serviceOrderCount: client.quantidadeOs ?? null,
    address: {
      street: [client.logradouro, client.numero, client.complemento].filter(Boolean).join(", ") || null,
      logradouro: client.logradouro,
      number: client.numero,
      complement: client.complemento,
      district: client.bairro,
      city: client.cidade,
      state: client.estado,
      postalCode: client.cep,
    },
  }))

const clientResponseSchema = z.object({ cliente: clientSchema }).transform(({ cliente }) => cliente)

export function listClients(signal?: AbortSignal) {
  return getAllPages("/clientes", clientSchema, signal)
}

export function createClient(payload: CreateClientPayload) {
  return postResource("/clientes", payload, clientResponseSchema)
}

export function updateClient(id: string, payload: UpdateClientPayload) {
  return patchResource(`/clientes/${id}`, payload, clientResponseSchema)
}
