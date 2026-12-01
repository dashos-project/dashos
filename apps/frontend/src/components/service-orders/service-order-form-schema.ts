import { z } from "zod"
import { SERVICE_ORDER_TYPE_IDS, type CreateServiceOrderPayload } from "../../services/service-orders-api"
import type { ServiceOrderKind } from "../../types/service-order"
import { endOfDayInstant, parseIsoDate, todayIsoDate } from "../../utils/iso-date"
import { equipmentPhotosSchema } from "../equipment/equipment-form-schema"

// limites de POST /ordens-servico
const ACCESSORIES_MAX_LENGTH = 500
const PROBLEM_MIN_LENGTH = 3
const PROBLEM_MAX_LENGTH = 5000
const NOTES_MAX_LENGTH = 5000
const MAX_SERVICES = 50

export const SERVICE_ORDER_KINDS = ["Orçamento", "Serviço"] as const satisfies readonly ServiceOrderKind[]

export function toServiceOrderKind(value: string): ServiceOrderKind | undefined {
  return SERVICE_ORDER_KINDS.find((kind) => kind === value)
}

const requiredText = (message: string) => z.string().trim().min(1, message)

// Mesmas regras da API: o código é livre (a sugestão OS-000001 é só uma recomendação) e a unicidade é conferida ao criar.
export const SERVICE_ORDER_CODE_MAX_LENGTH = 30
const SERVICE_ORDER_CODE_PATTERN = /^[A-Z0-9][A-Z0-9._/-]*$/

export function normalizedServiceOrderCode(value: string) {
  const code = value.trim().toUpperCase()
  return code.length <= SERVICE_ORDER_CODE_MAX_LENGTH && SERVICE_ORDER_CODE_PATTERN.test(code) ? code : null
}

export const identificationSchema = z.object({
  code: z.string().trim()
    .min(1, "Informe o código da OS.")
    .max(SERVICE_ORDER_CODE_MAX_LENGTH, `Use no máximo ${SERVICE_ORDER_CODE_MAX_LENGTH} caracteres.`)
    .refine((value) => normalizedServiceOrderCode(value) !== null, "Use letras, números, hífen, ponto, barra ou sublinhado, sem espaços."),
  clientId: requiredText("Selecione o cliente."),
  equipmentId: requiredText("Selecione o equipamento."),
  accessories: z.string().trim().max(ACCESSORIES_MAX_LENGTH, `Use no máximo ${ACCESSORIES_MAX_LENGTH} caracteres.`),
  photos: equipmentPhotosSchema,
})

export const serviceSchema = z
  .object({
    kind: z.string().refine((value) => toServiceOrderKind(value) !== undefined, "Selecione o tipo de OS."),
    serviceIds: z.array(z.number().int().positive()).max(MAX_SERVICES, `Adicione no máximo ${MAX_SERVICES} serviços.`),
    deadline: requiredText("Informe o prazo de entrega.")
      .refine((value) => parseIsoDate(value) !== null, "Informe uma data válida.")
      .refine((value) => parseIsoDate(value) === null || value >= todayIsoDate(), "O prazo deve ser hoje ou uma data futura."),
    technicianId: z.string(),
    problem: requiredText("Descreva o problema relatado.")
      .min(PROBLEM_MIN_LENGTH, `Use ao menos ${PROBLEM_MIN_LENGTH} caracteres.`)
      .max(PROBLEM_MAX_LENGTH, `Use no máximo ${PROBLEM_MAX_LENGTH} caracteres.`),
    notes: z.string().trim().max(NOTES_MAX_LENGTH, `Use no máximo ${NOTES_MAX_LENGTH} caracteres.`),
  })
  // a API exige ao menos um serviço apenas na OS sem orçamento; na OS com orçamento eles são definidos no diagnóstico
  .refine((values) => values.kind !== "Serviço" || values.serviceIds.length > 0, {
    message: "Adicione ao menos um serviço.",
    path: ["serviceIds"],
    when: () => true,
  })

export type IdentificationValues = z.input<typeof identificationSchema>
export type IdentificationField = keyof IdentificationValues
export type ServiceValues = z.input<typeof serviceSchema>
export type ServiceField = keyof ServiceValues

export const identificationFields = ["code", "clientId", "equipmentId", "accessories", "photos"] satisfies IdentificationField[]
export const serviceFields = ["kind", "serviceIds", "deadline", "technicianId", "problem", "notes"] satisfies ServiceField[]

export const emptyIdentification: IdentificationValues = {
  code: "",
  clientId: "",
  equipmentId: "",
  accessories: "",
  photos: [],
}

export const emptyService: ServiceValues = {
  kind: "Orçamento",
  serviceIds: [],
  deadline: "",
  technicianId: "",
  problem: "",
  notes: "",
}

export const identificationApiFields = {
  codigo: "code",
  clienteId: "clientId",
  equipamentoId: "equipmentId",
  acessorios: "accessories",
} as const satisfies Partial<Record<keyof CreateServiceOrderPayload, IdentificationField>>

export const serviceApiFields = {
  tipoOsId: "kind",
  servicos: "serviceIds",
  prazoAcordado: "deadline",
  tecnicoId: "technicianId",
  problema: "problem",
  observacoes: "notes",
} as const satisfies Partial<Record<keyof CreateServiceOrderPayload, ServiceField>>

// Os serviços só fazem parte da OS sem orçamento: com orçamento, o campo nem é exibido.
export function effectiveServiceIds(values: ServiceValues) {
  return values.kind === "Serviço" ? values.serviceIds : []
}

// O código sugerido não é enviado: a API atribui o próximo livre, evitando conflito se outra OS já o tiver usado.
export function toCreateServiceOrderPayload(
  identification: IdentificationValues,
  service: ServiceValues,
  suggestedCode?: string,
): CreateServiceOrderPayload | null {
  const kind = toServiceOrderKind(service.kind)
  if (!kind) return null
  const code = normalizedServiceOrderCode(identification.code)

  return {
    ...(code && code !== suggestedCode ? { codigo: code } : {}),
    clienteId: identification.clientId,
    equipamentoId: identification.equipmentId,
    tipoOsId: SERVICE_ORDER_TYPE_IDS[kind],
    acessorios: identification.accessories.trim() || null,
    problema: service.problem.trim(),
    observacoes: service.notes.trim() || null,
    prazoAcordado: endOfDayInstant(service.deadline),
    tecnicoId: service.technicianId || null,
    // o valor de cada item é o preço base do serviço, aplicado pela API quando `valorUni` é omitido
    servicos: effectiveServiceIds(service).map((id) => ({ tipoServicoId: id, quantidade: 1 })),
  }
}
