import { z } from "zod"
import type { CreateSupplierPayload, UpdateSupplierPayload } from "../../services/suppliers-api"
import type { Supplier } from "../../types/supplier"
import { splitStreetLine } from "../../utils/address"
import { isBrazilianStateCode } from "../../utils/brazilian-states"
import { digitsOnly, formatCep, formatCnpj, formatPhone, getPhoneError, isValidCnpj } from "../../utils/br-formats"

const NAME_MIN_LENGTH = 2
const NAME_MAX_LENGTH = 120
const EMAIL_MAX_LENGTH = 180

const requiredText = (message: string) => z.string().trim().min(1, message)

export function createSupplierFormSchema(existingCnpj?: string | null) {
  const existingCnpjDigits = existingCnpj ? digitsOnly(existingCnpj) : ""
  return z.object({
  cnpj: z.string().superRefine((value, ctx) => {
    const digits = digitsOnly(value)
    const fail = (message: string) => ctx.addIssue({ code: "custom", message })
    if (digits.length === 0) return fail("Informe o CNPJ.")
    if (existingCnpj !== undefined && digits === existingCnpjDigits) return

    if (digits.length !== 14) fail("Digite um CNPJ com 14 dígitos.")
    else if (!isValidCnpj(digits)) fail("CNPJ inválido. Confira os números digitados.")
  }),
  tradeName: requiredText("Informe o nome fantasia.")
    .min(NAME_MIN_LENGTH, `Use ao menos ${NAME_MIN_LENGTH} caracteres.`)
    .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
  contactPerson: requiredText("Informe o responsável.").max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
  phone: z.string().superRefine((value, ctx) => {
    const error = digitsOnly(value).length === 0 ? "Informe o telefone." : getPhoneError(value)
    if (error) ctx.addIssue({ code: "custom", message: error })
  }),
  email: z.string().trim().max(EMAIL_MAX_LENGTH, `Use no máximo ${EMAIL_MAX_LENGTH} caracteres.`)
    .refine((value) => value === "" || z.email().safeParse(value).success, "Informe um e-mail válido, como nome@exemplo.com."),
  cep: z.string().refine((value) => digitsOnly(value).length === 8, "Informe o CEP com 8 dígitos."),
  street: requiredText("Informe a rua."),
  number: requiredText("Informe o número."),
  complement: z.string().trim(),
  district: requiredText("Informe o bairro."),
  city: requiredText("Informe a cidade."),
  state: z.string().refine(isBrazilianStateCode, "Selecione o estado."),
  notes: z.string().trim(),
  })
}

export const supplierFormSchema = createSupplierFormSchema()

export type SupplierFormField = keyof z.input<typeof supplierFormSchema>
export type SupplierFormValues = Record<SupplierFormField, string>

export const emptySupplierForm: SupplierFormValues = {
  cnpj: "",
  tradeName: "",
  contactPerson: "",
  phone: "",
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

export const supplierApiFields = {
  nomeFantasia: "tradeName",
  cnpj: "cnpj",
  telefone: "phone",
  email: "email",
  contatoResponsavel: "contactPerson",
  observacoes: "notes",
  logradouro: "street",
  numero: "number",
  complemento: "complement",
  bairro: "district",
  cidade: "city",
  estado: "state",
  cep: "cep",
} as const satisfies Record<keyof CreateSupplierPayload, SupplierFormField>

export function toSupplierFormValues(supplier: Supplier): SupplierFormValues {
  const legacyStreet = splitStreetLine(supplier.address.street)
  return {
    ...emptySupplierForm,
    tradeName: supplier.tradeName,
    cnpj: supplier.cnpj ? formatCnpj(supplier.cnpj) : "",
    contactPerson: supplier.contactPerson ?? "",
    phone: supplier.phone ? formatPhone(supplier.phone) : "",
    email: supplier.email ?? "",
    notes: supplier.notes ?? "",
    cep: supplier.address.cep ? formatCep(supplier.address.cep) : "",
    street: supplier.address.street && !("number" in supplier.address) ? legacyStreet.street : supplier.address.street ?? "",
    number: "number" in supplier.address ? supplier.address.number ?? "" : legacyStreet.number,
    complement: "complement" in supplier.address ? supplier.address.complement ?? "" : legacyStreet.complement,
    district: supplier.address.district ?? "",
    city: supplier.address.city ?? "",
    state: supplier.address.state ?? "",
  }
}

function nullableText(value: string) {
  return value.trim() || null
}

export function toCreateSupplierPayload(values: SupplierFormValues): CreateSupplierPayload {
  const cnpj = digitsOnly(values.cnpj)
  const phone = digitsOnly(values.phone)
  return {
    nomeFantasia: values.tradeName.trim(),
    cnpj: cnpj || null,
    telefone: phone ? formatPhone(phone) : null,
    email: nullableText(values.email),
    contatoResponsavel: nullableText(values.contactPerson),
    observacoes: nullableText(values.notes),
    logradouro: nullableText(values.street),
    numero: nullableText(values.number),
    complemento: nullableText(values.complement),
    bairro: nullableText(values.district),
    cidade: nullableText(values.city),
    estado: nullableText(values.state),
    cep: nullableText(values.cep),
  }
}

export function toUpdateSupplierPayload(supplier: Supplier, values: SupplierFormValues): UpdateSupplierPayload {
  const next = toCreateSupplierPayload(values)
  const initial: CreateSupplierPayload = {
    nomeFantasia: supplier.tradeName.trim(),
    cnpj: supplier.cnpj ? digitsOnly(supplier.cnpj) : null,
    telefone: supplier.phone ? formatPhone(supplier.phone) : null,
    email: supplier.email ? nullableText(supplier.email) : null,
    contatoResponsavel: supplier.contactPerson ? nullableText(supplier.contactPerson) : null,
    observacoes: supplier.notes ? nullableText(supplier.notes) : null,
    logradouro: supplier.address.street ? nullableText(supplier.address.street) : null,
    numero: supplier.address.number ? nullableText(supplier.address.number) : null,
    complemento: supplier.address.complement ? nullableText(supplier.address.complement) : null,
    bairro: supplier.address.district ? nullableText(supplier.address.district) : null,
    cidade: supplier.address.city ? nullableText(supplier.address.city) : null,
    estado: supplier.address.state ? nullableText(supplier.address.state) : null,
    cep: supplier.address.cep ? (digitsOnly(supplier.address.cep).length === 8 ? formatCep(supplier.address.cep) : supplier.address.cep) : null,
  }
  const payload: UpdateSupplierPayload = {}

  if (next.nomeFantasia !== initial.nomeFantasia) payload.nomeFantasia = next.nomeFantasia
  if (next.cnpj !== initial.cnpj) payload.cnpj = next.cnpj
  if (next.telefone !== initial.telefone) payload.telefone = next.telefone
  if (next.email !== initial.email) payload.email = next.email
  if (next.observacoes !== initial.observacoes) payload.observacoes = next.observacoes
  if (next.contatoResponsavel !== initial.contatoResponsavel) payload.contatoResponsavel = next.contatoResponsavel
  if (next.logradouro !== initial.logradouro) payload.logradouro = next.logradouro
  if (next.numero !== initial.numero) payload.numero = next.numero
  if (next.complemento !== initial.complemento) payload.complemento = next.complemento
  if (next.bairro !== initial.bairro) payload.bairro = next.bairro
  if (next.cidade !== initial.cidade) payload.cidade = next.cidade
  if (next.estado !== initial.estado) payload.estado = next.estado
  if (next.cep !== initial.cep) payload.cep = next.cep
  return payload
}
