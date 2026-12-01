import { z } from "zod"
import type { Supplier } from "../types/supplier"
import { digitsOnly } from "../utils/br-formats"
import { getAllPages, patchResource, postResource } from "./http/api-client"

export interface CreateSupplierPayload {
  nomeFantasia: string
  cnpj: string | null
  telefone: string | null
  email: string | null
  contatoResponsavel: string | null
  observacoes: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
}

export type UpdateSupplierPayload = Partial<CreateSupplierPayload> & { ativo?: boolean }

export interface SupplierListFilters {
  busca?: string
  ativo?: boolean
}

const nullableText = z.string().nullish().transform((value) => value ?? null)

const cnpjSchema = z
  .string()
  .nullish()
  .transform((value) => value == null ? null : digitsOnly(value))
  .refine((value) => value === null || value.length === 14, "CNPJ da resposta da API deve conter 14 dígitos.")

const supplierSchema = z
  .object({
    id: z.string().uuid(),
    nomeFantasia: z.string(),
    cnpj: cnpjSchema,
    telefone: nullableText,
    email: nullableText,
    contatoResponsavel: nullableText,
    observacoes: nullableText,
    ativo: z.boolean(),
    logradouro: nullableText,
    numero: nullableText,
    complemento: nullableText,
    bairro: nullableText,
    cidade: nullableText,
    estado: nullableText,
    cep: nullableText,
  })
  .transform((supplier): Supplier => ({
    id: supplier.id,
    tradeName: supplier.nomeFantasia,
    cnpj: supplier.cnpj,
    phone: supplier.telefone,
    email: supplier.email,
    notes: supplier.observacoes,
    contactPerson: supplier.contatoResponsavel,
    active: supplier.ativo,
    address: {
      street: supplier.logradouro,
      number: supplier.numero,
      complement: supplier.complemento,
      district: supplier.bairro,
      city: supplier.cidade,
      state: supplier.estado,
      cep: supplier.cep,
    },
  }))

const supplierResponseSchema = z.object({ fornecedor: supplierSchema }).transform(({ fornecedor }) => fornecedor)

function supplierListPath(filters: SupplierListFilters) {
  const params = new URLSearchParams()
  if (filters.busca !== undefined) params.set("busca", filters.busca)
  if (filters.ativo !== undefined) params.set("ativo", String(filters.ativo))
  const query = params.toString()
  return query ? `/fornecedores?${query}` : "/fornecedores"
}

export function listSuppliers(filters: SupplierListFilters = {}, signal?: AbortSignal) {
  return getAllPages(supplierListPath(filters), supplierSchema, signal)
}

export function createSupplier(payload: CreateSupplierPayload) {
  return postResource("/fornecedores", payload, supplierResponseSchema)
}

export function updateSupplier(id: string, payload: UpdateSupplierPayload) {
  return patchResource(`/fornecedores/${id}`, payload, supplierResponseSchema)
}
