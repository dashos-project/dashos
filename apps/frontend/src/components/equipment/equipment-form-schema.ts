import { z } from "zod"
import type { CreateEquipmentPayload, UpdateEquipmentPayload } from "../../services/equipment-api"
import type { Equipment } from "../../types/equipment"

const NAME_MIN_LENGTH = 2
const NAME_MAX_LENGTH = 120
const SERIAL_MAX_LENGTH = 50
const LABEL_CODE_MAX_LENGTH = 40
const BRAND_MAX_LENGTH = 80
const MODEL_MAX_LENGTH = 100

export const PHOTO_ACCEPTED_TYPES = ["image/jpeg", "image/png"]
export const PHOTO_MAX_TOTAL_BYTES = 20 * 1024 * 1024

// Mesmas regras da API: a etiqueta é livre (a sugestão EQP-000001 é só uma recomendação) e única.
const EQUIPMENT_TAG_PATTERN = /^[A-Z0-9][A-Z0-9._/-]*$/

const requiredText = (message: string) => z.string().trim().min(1, message)

// Na edição, uma etiqueta antiga que não siga as regras atuais continua aceita enquanto não for alterada.
function equipmentTagSchema(currentTag?: string) {
  return z.string().trim()
    .min(1, "Informe o código de etiqueta.")
    .max(LABEL_CODE_MAX_LENGTH, `Use no máximo ${LABEL_CODE_MAX_LENGTH} caracteres.`)
    .refine((tag) => tag === currentTag || EQUIPMENT_TAG_PATTERN.test(tag.toUpperCase()), "Use letras, números, hífen, ponto, barra ou sublinhado, sem espaços.")
}

// as fotos ainda não são enviadas: a API não tem armazenamento de imagens de equipamento
export const equipmentPhotosSchema = z.array(z.instanceof(File))
  .refine((files) => files.every((file) => PHOTO_ACCEPTED_TYPES.includes(file.type)), "Envie apenas imagens JPG, JPEG ou PNG.")
  .refine((files) => files.reduce((sum, file) => sum + file.size, 0) <= PHOTO_MAX_TOTAL_BYTES, "As fotos devem somar até 20 MB.")

export const equipmentFormSchemaFor = (currentTag?: string) => z.object({
  clientId: requiredText("Selecione o cliente."),
  typeId: requiredText("Selecione o tipo de equipamento.")
    .refine((val) => Number.isInteger(Number(val)) && Number(val) > 0, "Selecione o tipo de equipamento."),
  name: requiredText("Informe o nome do equipamento.")
    .min(NAME_MIN_LENGTH, `Use ao menos ${NAME_MIN_LENGTH} caracteres.`)
    .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
  serialOrImei: z.string().trim()
    .max(SERIAL_MAX_LENGTH, `Use no máximo ${SERIAL_MAX_LENGTH} caracteres.`)
    .regex(/^[A-Za-z0-9-]*$/, "Use apenas letras, números e hífen."),
  code: equipmentTagSchema(currentTag),
  brand: requiredText("Informe a marca.")
    .max(BRAND_MAX_LENGTH, `Use no máximo ${BRAND_MAX_LENGTH} caracteres.`),
  model: requiredText("Informe o modelo.")
    .max(MODEL_MAX_LENGTH, `Use no máximo ${MODEL_MAX_LENGTH} caracteres.`),
  photos: equipmentPhotosSchema,
})

export type EquipmentFormValues = z.input<ReturnType<typeof equipmentFormSchemaFor>>
export type EquipmentFormField = keyof EquipmentFormValues

export const emptyEquipmentForm: EquipmentFormValues = {
  clientId: "",
  typeId: "",
  name: "",
  serialOrImei: "",
  code: "",
  brand: "",
  model: "",
  photos: [],
}

export const equipmentApiFields = {
  nome: "name",
  serieImei: "serialOrImei",
  codigoEtiqueta: "code",
  marca: "brand",
  modelo: "model",
  clienteId: "clientId",
  tipoEquipId: "typeId",
} as const

export function toEquipmentFormValues(item: Equipment): EquipmentFormValues {
  return {
    clientId: item.clientId,
    typeId: item.typeId !== undefined ? String(item.typeId) : "",
    name: item.name,
    serialOrImei: item.serialOrImei ?? "",
    code: item.code,
    brand: item.brand,
    model: item.model,
    photos: [],
  }
}

// a etiqueta sugerida não é enviada: a API atribui a próxima livre, evitando conflito se outra já a tiver usado
export function toCreateEquipmentPayload(values: EquipmentFormValues, suggestedTag?: string): CreateEquipmentPayload {
  const tag = values.code.trim().toUpperCase()
  return {
    clienteId: values.clientId.trim(),
    tipoEquipId: Number(values.typeId),
    nome: values.name.trim() || null,
    serieImei: values.serialOrImei.trim() || null,
    codigoEtiqueta: tag && tag !== suggestedTag ? tag : null,
    marca: values.brand.trim() || null,
    modelo: values.model.trim() || null,
  }
}

export function toUpdateEquipmentPayload(
  current: Equipment,
  values: EquipmentFormValues,
): UpdateEquipmentPayload | null {
  const payload: UpdateEquipmentPayload = {}
  let hasChanges = false

  const nextTypeId = Number(values.typeId)
  if (current.typeId !== undefined && nextTypeId !== current.typeId) {
    payload.tipoEquipId = nextTypeId
    hasChanges = true
  }

  const nextName = values.name.trim() || null
  if (nextName !== (current.name.trim() || null)) {
    payload.nome = nextName
    hasChanges = true
  }

  const nextSerial = values.serialOrImei.trim() || null
  if (nextSerial !== (current.serialOrImei?.trim() || null)) {
    payload.serieImei = nextSerial
    hasChanges = true
  }

  const typedCode = values.code.trim()
  const nextCode = typedCode === current.code.trim() ? typedCode : typedCode.toUpperCase() || null
  if (nextCode !== (current.code.trim() || null)) {
    payload.codigoEtiqueta = nextCode
    hasChanges = true
  }

  const nextBrand = values.brand.trim() || null
  if (nextBrand !== (current.brand.trim() || null)) {
    payload.marca = nextBrand
    hasChanges = true
  }

  const nextModel = values.model.trim() || null
  if (nextModel !== (current.model.trim() || null)) {
    payload.modelo = nextModel
    hasChanges = true
  }

  return hasChanges ? payload : null
}
