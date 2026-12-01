import axios from "axios"
import { z } from "zod"
import { isBrazilianStateCode } from "../utils/brazilian-states"
import { digitsOnly } from "../utils/br-formats"

// Serviço público de terceiros, isolado do cliente HTTP da API do DashOS: não recebe token nem baseURL configurável.
const viaCepClient = axios.create({
  baseURL: "https://viacep.com.br/ws",
  allowAbsoluteUrls: false,
  timeout: 10_000,
  headers: { Accept: "application/json" },
})

const CEP_PATTERN = /^\d{8}$/

export interface ViaCepAddress {
  street: string
  complement: string
  district: string
  city: string
  state: string
}

export type CepLookupResult =
  | { kind: "found", address: ViaCepAddress }
  | { kind: "not-found" }
  | { kind: "invalid" }

export class CepLookupError extends Error {
  constructor() {
    super("Não foi possível consultar o CEP.")
    this.name = "CepLookupError"
  }
}

// O ViaCEP responde 200 com { erro: true } (em algumas versões, a string "true") para CEPs inexistentes.
const notFoundSchema = z.object({ erro: z.union([z.literal(true), z.literal("true")]) })

const addressSchema = z.object({
  cep: z.string(),
  logradouro: z.string(),
  complemento: z.string(),
  bairro: z.string(),
  localidade: z.string().trim().min(1),
  uf: z.string().refine(isBrazilianStateCode),
})

export function isCompleteCep(digits: string) {
  return CEP_PATTERN.test(digits)
}

export async function lookupCep(cep: string, signal?: AbortSignal): Promise<CepLookupResult> {
  const digits = digitsOnly(cep)
  if (!isCompleteCep(digits)) return { kind: "invalid" }

  let body: unknown
  try {
    const response = await viaCepClient.get<unknown>(`/${digits}/json/`, { signal })
    body = response.data
  } catch (error) {
    if (axios.isCancel(error)) throw error
    if (axios.isAxiosError(error) && error.response?.status === 400) return { kind: "invalid" }
    throw new CepLookupError()
  }

  if (notFoundSchema.safeParse(body).success) return { kind: "not-found" }

  const parsed = addressSchema.safeParse(body)
  if (!parsed.success || digitsOnly(parsed.data.cep) !== digits) throw new CepLookupError()

  const address = parsed.data
  return {
    kind: "found",
    address: {
      street: address.logradouro.trim(),
      complement: address.complemento.trim(),
      district: address.bairro.trim(),
      city: address.localidade.trim(),
      state: address.uf,
    },
  }
}
