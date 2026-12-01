import { z } from "zod"
import type { CreateClientPayload, UpdateClientPayload } from "../../services/clients-api"
import type { Client, ClientPersonType } from "../../types/client"
import { isBrazilianStateCode } from "../../utils/brazilian-states"
import { digitsOnly, formatCpfCnpj, formatPhone, getPhoneError, isValidCnpj, isValidCpf } from "../../utils/br-formats"

const NAME_MIN_LENGTH = 2
const NAME_MAX_LENGTH = 120
const NOTES_MAX_LENGTH = 1000

const requiredText = (message: string) => z.string().trim().min(1, message)

const phone = z.string().superRefine((value, ctx) => {
  const error = getPhoneError(value)
  if (error) ctx.addIssue({ code: "custom", message: error })
})

export const clientFormSchema = z.object({
  name: requiredText("Informe o nome do cliente.")
    .min(NAME_MIN_LENGTH, `Use ao menos ${NAME_MIN_LENGTH} caracteres.`)
    .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
  document: z.string().superRefine((value, ctx) => {
    const digits = digitsOnly(value)
    const fail = (message: string) => ctx.addIssue({ code: "custom", message })

    if (digits.length === 0) fail("Informe o CPF ou o CNPJ.")
    else if (digits.length === 11) {
      if (!isValidCpf(digits)) fail("CPF inválido. Confira os números digitados.")
    } else if (digits.length === 14) {
      if (!isValidCnpj(digits)) fail("CNPJ inválido. Confira os números digitados.")
    } else fail("Digite um CPF com 11 dígitos ou um CNPJ com 14 dígitos.")
  }),
  primaryPhone: z.string().min(1, "Informe ao menos um telefone.").pipe(phone),
  secondaryPhone: z.string().pipe(z.union([z.literal(""), phone])),
  email: requiredText("Informe o e-mail.").pipe(z.email("Informe um e-mail válido, como nome@exemplo.com.")),
  cep: z.string().refine((value) => digitsOnly(value).length === 8, "Informe o CEP com 8 dígitos."),
  street: requiredText("Informe a rua."),
  number: requiredText("Informe o número."),
  complement: z.string().trim(),
  district: requiredText("Informe o bairro."),
  city: requiredText("Informe a cidade."),
  state: z.string().refine(isBrazilianStateCode, "Selecione o estado."),
  notes: z.string().trim().max(NOTES_MAX_LENGTH, `Use no máximo ${NOTES_MAX_LENGTH} caracteres.`),
})

export type ClientFormField = keyof z.input<typeof clientFormSchema>
export type ClientFormValues = Record<ClientFormField, string>

export const emptyClientForm: ClientFormValues = {
  name: "",
  document: "",
  primaryPhone: "",
  secondaryPhone: "",
  email: "",
  cep: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
  notes: "",
}

export const clientApiFields = {
  nome: "name",
  tipo: "document",
  cpfCnpj: "document",
  tel1: "primaryPhone",
  tel2: "secondaryPhone",
  email: "email",
  obs: "notes",
  logradouro: "street",
  numero: "number",
  complemento: "complement",
  bairro: "district",
  cidade: "city",
  estado: "state",
  cep: "cep",
} as const satisfies Record<keyof CreateClientPayload, ClientFormField>

export function personTypeFromDocument(digits: string): ClientPersonType | null {
  if (digits.length === 11) return "PF"
  if (digits.length === 14) return "PJ"
  return null
}

export function toClientFormValues(client: Client): ClientFormValues {
  return {
    ...emptyClientForm,
    name: client.name,
    document: client.document ? formatCpfCnpj(client.document) : "",
    primaryPhone: client.primaryPhone ? formatPhone(client.primaryPhone) : "",
    secondaryPhone: client.secondaryPhone ? formatPhone(client.secondaryPhone) : "",
    email: client.email ?? "",
    cep: client.address.postalCode ?? "",
    street: client.address.logradouro ?? "",
    number: client.address.number ?? "",
    complement: client.address.complement ?? "",
    district: client.address.district ?? "",
    city: client.address.city ?? "",
    state: client.address.state ?? "",
    notes: client.notes ?? "",
  }
}

function optionalText(value: string) {
  return value.trim() || null
}

function toClientPayload(values: ClientFormValues, personType: ClientPersonType): CreateClientPayload {
  return {
    nome: values.name.trim(),
    tipo: personType === "PF" ? "F" : "J",
    cpfCnpj: digitsOnly(values.document),
    tel1: digitsOnly(values.primaryPhone),
    tel2: digitsOnly(values.secondaryPhone) || null,
    email: optionalText(values.email),
    obs: optionalText(values.notes),
    logradouro: optionalText(values.street),
    numero: optionalText(values.number),
    complemento: optionalText(values.complement),
    bairro: optionalText(values.district),
    cidade: optionalText(values.city),
    estado: optionalText(values.state),
    cep: digitsOnly(values.cep) || null,
  }
}

export function toCreateClientPayload(values: ClientFormValues): CreateClientPayload | null {
  const personType = personTypeFromDocument(digitsOnly(values.document))
  if (!personType) return null
  return toClientPayload(values, personType)
}

export function toUpdateClientPayload(client: Client, values: ClientFormValues): UpdateClientPayload {
  const next = toClientPayload(values, client.personType)
  const initial: CreateClientPayload = {
    nome: client.name,
    tipo: client.personType === "PF" ? "F" : "J",
    cpfCnpj: client.document,
    tel1: client.primaryPhone,
    tel2: client.secondaryPhone,
    email: client.email,
    obs: client.notes,
    logradouro: client.address.logradouro,
    numero: client.address.number,
    complemento: client.address.complement,
    bairro: client.address.district,
    cidade: client.address.city,
    estado: client.address.state,
    cep: client.address.postalCode,
  }
  const payload: UpdateClientPayload = {}

  if (next.nome !== initial.nome) payload.nome = next.nome
  if (next.tipo !== initial.tipo) payload.tipo = next.tipo
  if (next.cpfCnpj !== initial.cpfCnpj) payload.cpfCnpj = next.cpfCnpj
  if (next.tel1 !== initial.tel1) payload.tel1 = next.tel1
  if (next.tel2 !== initial.tel2) payload.tel2 = next.tel2
  if (next.email !== initial.email) payload.email = next.email
  if (next.obs !== initial.obs) payload.obs = next.obs
  if (next.logradouro !== initial.logradouro) payload.logradouro = next.logradouro
  if (next.numero !== initial.numero) payload.numero = next.numero
  if (next.complemento !== initial.complemento) payload.complemento = next.complemento
  if (next.bairro !== initial.bairro) payload.bairro = next.bairro
  if (next.cidade !== initial.cidade) payload.cidade = next.cidade
  if (next.estado !== initial.estado) payload.estado = next.estado
  if (next.cep !== initial.cep) payload.cep = next.cep

  return payload
}
