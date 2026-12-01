import { z } from "zod"
import type { PaymentMethodItem, ProductItem } from "../types/product"
import { getAllPages, getResource } from "./http/api-client"

const productItemSchema = z
  .object({
    id: z.uuid(),
    cod: z.string(),
    nome: z.string(),
    precoVenda: z.coerce.number().nullable(),
    estoqueAtual: z.coerce.number(),
    ativo: z.boolean(),
  })
  .transform((item): ProductItem => ({
    id: item.id,
    code: item.cod,
    name: item.nome,
    salePrice: item.precoVenda,
    currentStock: item.estoqueAtual,
    active: item.ativo,
  }))

const paymentMethodItemSchema = z
  .object({
    id: z.coerce.number(),
    nome: z.string(),
    requerTroco: z.boolean(),
    permiteParcelamento: z.boolean(),
    maxParcelas: z.number().int().min(1),
    ativo: z.boolean(),
  })
  .transform((item): PaymentMethodItem => ({
    id: item.id,
    name: item.nome,
    requiresChange: item.requerTroco,
    allowsInstallments: item.permiteParcelamento,
    maxInstallments: item.permiteParcelamento ? item.maxParcelas : 1,
    active: item.ativo,
  }))

const productSearchResponseSchema = z.object({
  itens: z.array(productItemSchema),
  total: z.coerce.number(),
  pagina: z.coerce.number(),
  limite: z.coerce.number(),
})

export interface ListProductsParams {
  busca?: string
  ativo?: boolean
  limite?: number
  pagina?: number
}

export function listProducts(paramsOrSignal?: ListProductsParams | AbortSignal, signalArg?: AbortSignal): Promise<ProductItem[]> {
  const isSignal = paramsOrSignal instanceof AbortSignal
  const params = isSignal ? undefined : paramsOrSignal
  const signal = isSignal ? paramsOrSignal : signalArg

  const searchParams = new URLSearchParams()
  if (params?.ativo !== undefined) searchParams.set("ativo", String(params.ativo))
  else searchParams.set("ativo", "true")

  const buscaTrimmed = params?.busca?.trim()
  if (buscaTrimmed) {
    searchParams.set("busca", buscaTrimmed)
  }

  if (params?.limite !== undefined) searchParams.set("limite", String(params.limite))
  if (params?.pagina !== undefined) searchParams.set("pagina", String(params.pagina))

  const queryString = searchParams.toString()
  const path = queryString ? `/produtos?${queryString}` : "/produtos"

  return getAllPages(path, productItemSchema, signal)
}

export function searchProducts(query?: string, signal?: AbortSignal): Promise<ProductItem[]> {
  const params = new URLSearchParams()
  params.set("ativo", "true")
  params.set("limite", "20")

  const trimmed = query?.trim()
  if (trimmed) {
    params.set("busca", trimmed)
  }

  return getResource(`/produtos?${params.toString()}`, productSearchResponseSchema, { signal })
    .then((response) => response.itens)
}

export function listPaymentMethods(signal?: AbortSignal): Promise<PaymentMethodItem[]> {
  return getAllPages("/formas-pagamento?ativo=true", paymentMethodItemSchema, signal)
}
