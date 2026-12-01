import { z } from "zod"
import type { CreateServicePayload, UpdateServicePayload } from "../../services/services-api"
import type { Service } from "../../types/service"
import { digitsOnly } from "../../utils/br-formats"
import { formatCurrency } from "../../utils/format-currency"

const NAME_MIN_LENGTH = 3
const NAME_MAX_LENGTH = 120
const DESCRIPTION_MAX_LENGTH = 1000
const BASE_PRICE_MAX_DIGITS = 10
const MAX_INTEGER = 2_147_483_647
const HOURS_PER_DAY = 24
const REPAIR_MAX_DAYS = Math.floor(MAX_INTEGER / HOURS_PER_DAY)

export const REPAIR_TIME_UNITS = ["hours", "days"] as const
export type RepairTimeUnit = (typeof REPAIR_TIME_UNITS)[number]
export const DEFAULT_REPAIR_TIME = "1"

const requiredText = (message: string) => z.string().trim().min(1, message)

const days = (message: string) => z.string().refine((value) => digitsOnly(value).length > 0, message)

export const serviceFormSchema = z.object({
  name: requiredText("Informe o nome do serviço.")
    .min(NAME_MIN_LENGTH, `Use ao menos ${NAME_MIN_LENGTH} caracteres.`)
    .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
  description: requiredText("Informe a descrição do serviço.").max(DESCRIPTION_MAX_LENGTH, `Use no máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`),
  basePrice: z.string()
    .refine((value) => digitsOnly(value).length > 0, "Informe o valor base.")
    .refine((value) => digitsOnly(value).replace(/^0+/, "").length <= BASE_PRICE_MAX_DIGITS, "Informe um valor de até R$ 99.999.999,99."),
  warrantyDays: days("Informe a garantia em dias.")
    .refine((value) => Number(digitsOnly(value)) <= MAX_INTEGER, "Informe uma quantidade de dias válida."),
  // o limite em dias garante que a conversão para horas caiba no inteiro da API em qualquer unidade
  repairTime: z.string()
    .refine((value) => digitsOnly(value).length > 0, "Informe o prazo de conserto.")
    .refine((value) => digitsOnly(value).length === 0 || Number(digitsOnly(value)) > 0, "O prazo deve ser maior que zero.")
    .refine((value) => Number(digitsOnly(value)) <= REPAIR_MAX_DAYS, "Informe um prazo válido."),
  repairUnit: z.enum(REPAIR_TIME_UNITS),
})

export type ServiceFormValues = z.input<typeof serviceFormSchema>
export type ServiceFormField = keyof ServiceFormValues

export const emptyServiceForm: ServiceFormValues = {
  name: "",
  description: "",
  basePrice: "",
  warrantyDays: "",
  repairTime: DEFAULT_REPAIR_TIME,
  repairUnit: "days",
}

export const serviceApiFields = {
  nome: "name",
  descricao: "description",
  precoBase: "basePrice",
  garantiaDias: "warrantyDays",
  prazoEstimadoHoras: "repairTime",
} as const satisfies Record<keyof CreateServicePayload, ServiceFormField>

// A API guarda o prazo em horas; a interface permite informá-lo em horas ou em dias. Toda conversão passa por aqui.
export function toRepairHours(repairTime: string, unit: RepairTimeUnit) {
  const amount = Number(digitsOnly(repairTime))
  return unit === "days" ? amount * HOURS_PER_DAY : amount
}

// prazo cadastrado em dias inteiros é exibido em dias; os demais, em horas, sem arredondamento
function fromRepairHours(hours: number): { repairTime: string, repairUnit: RepairTimeUnit } {
  return hours % HOURS_PER_DAY === 0
    ? { repairTime: String(hours / HOURS_PER_DAY), repairUnit: "days" }
    : { repairTime: String(hours), repairUnit: "hours" }
}

export function toCreateServicePayload(values: ServiceFormValues): CreateServicePayload {
  return {
    nome: values.name.trim(),
    descricao: values.description.trim(),
    precoBase: Number(digitsOnly(values.basePrice)) / 100,
    garantiaDias: Number(digitsOnly(values.warrantyDays)),
    prazoEstimadoHoras: toRepairHours(values.repairTime, values.repairUnit),
  }
}

export function toServiceFormValues(service: Service): ServiceFormValues {
  return {
    name: service.name,
    description: service.description ?? "",
    basePrice: service.basePrice === null ? "" : formatCurrency(service.basePrice),
    warrantyDays: service.warrantyDays === null ? "" : String(service.warrantyDays),
    ...(service.estimatedHours === null ? { repairTime: "", repairUnit: "days" } : fromRepairHours(service.estimatedHours)),
  }
}

function numberChanged(value: string, initial: string) {
  return digitsOnly(initial) === "" || Number(digitsOnly(value)) !== Number(digitsOnly(initial))
}

// envia só os campos alterados; o prazo é comparado em horas, a unidade exibida não importa
export function toUpdateServicePayload(service: Service, values: ServiceFormValues): UpdateServicePayload {
  const initial = toServiceFormValues(service)
  const next = toCreateServicePayload(values)
  const payload: UpdateServicePayload = {}

  if (values.name.trim() !== initial.name) payload.nome = next.nome
  if (values.description.trim() !== initial.description) payload.descricao = next.descricao
  if (numberChanged(values.basePrice, initial.basePrice)) payload.precoBase = next.precoBase
  if (numberChanged(values.warrantyDays, initial.warrantyDays)) payload.garantiaDias = next.garantiaDias
  if (next.prazoEstimadoHoras !== service.estimatedHours) payload.prazoEstimadoHoras = next.prazoEstimadoHoras

  return payload
}
