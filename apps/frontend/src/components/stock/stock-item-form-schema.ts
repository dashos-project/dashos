import { z } from "zod"
import type { CreateStockItemPayload, StockItemPayload, UpdateStockItemPayload } from "../../services/stock-items-api"
import type { StockItem, StockItemKind } from "../../types/stock"
import { fromCents, toCents } from "../../utils/money"

const CODE_MAX_LENGTH = 50
const NAME_MIN_LENGTH = 3
const NAME_MAX_LENGTH = 150
const BRAND_MAX_LENGTH = 80
const CATEGORY_MAX_LENGTH = 100
const LOCATION_MAX_LENGTH = 80
const DESCRIPTION_MAX_LENGTH = 1000
export const MAX_STOCK_QUANTITY = 100_000

// código interno (PEC-000001) ou código de barras: letras, números e separadores comuns, sem espaços
const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/
const INTEGER_PATTERN = /^\d+$/

const optionalText = (max: number) => z.string().trim().max(max, `Use no máximo ${max} caracteres.`)

const quantityText = (label: string, required: boolean) => z.string().trim()
  .refine((value) => !required || value !== "", `Informe ${label}.`)
  .refine((value) => value === "" || INTEGER_PATTERN.test(value), "Use apenas números inteiros.")
  .refine((value) => value === "" || Number(value) <= MAX_STOCK_QUANTITY, `Use no máximo ${MAX_STOCK_QUANTITY.toLocaleString("pt-BR")}.`)

// Na edição, um código antigo fora do padrão atual continua aceito enquanto não for alterado.
export function stockItemFormSchemaFor(kind: StockItemKind, currentCode?: string | null) {
  return z.object({
    code: z.string().trim()
      .min(1, "Informe o código interno ou o código de barras.")
      .max(CODE_MAX_LENGTH, `Use no máximo ${CODE_MAX_LENGTH} caracteres.`)
      .refine((code) => code === currentCode || CODE_PATTERN.test(code), "Use letras, números, hífen, ponto, barra ou sublinhado, sem espaços."),
    name: z.string().trim()
      .min(1, "Informe o nome.")
      .min(NAME_MIN_LENGTH, `Use ao menos ${NAME_MIN_LENGTH} caracteres.`)
      .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
    brand: optionalText(BRAND_MAX_LENGTH),
    model: optionalText(BRAND_MAX_LENGTH),
    category: kind === "product"
      ? z.string().trim().min(1, "Informe a categoria.").max(CATEGORY_MAX_LENGTH, `Use no máximo ${CATEGORY_MAX_LENGTH} caracteres.`)
      : optionalText(CATEGORY_MAX_LENGTH),
    description: optionalText(DESCRIPTION_MAX_LENGTH),
    supplierId: z.string(),
    costCents: z.number().int().nonnegative().nullable().refine((value) => value !== null, "Informe o custo unitário."),
    // produto comercializado precisa de preço; para peça o preço é opcional (pode ser cobrado manualmente na OS)
    saleCents: kind === "product"
      ? z.number().int().nullable().refine((value) => value !== null && value > 0, "Informe o preço de venda.")
      : z.number().int().nonnegative().nullable(),
    initialStock: quantityText("a quantidade inicial", false),
    minimumStock: quantityText("o estoque mínimo", true),
    location: optionalText(LOCATION_MAX_LENGTH),
  })
}

export type StockItemFormValues = z.input<ReturnType<typeof stockItemFormSchemaFor>>
export type StockItemFormField = keyof StockItemFormValues

export const emptyStockItemForm: StockItemFormValues = {
  code: "",
  name: "",
  brand: "",
  model: "",
  category: "",
  description: "",
  supplierId: "",
  costCents: null,
  saleCents: null,
  initialStock: "",
  minimumStock: "",
  location: "",
}

// campos da API → campos do formulário (erros de validação devolvidos pela API)
export const stockItemApiFields = {
  cod: "code",
  nome: "name",
  marcaCompativel: "brand",
  modeloCompativel: "model",
  categoria: "category",
  desc: "description",
  fornecedorId: "supplierId",
  precoCusto: "costCents",
  precoVenda: "saleCents",
  estoqueInicial: "initialStock",
  estoqueMinimo: "minimumStock",
  localizacao: "location",
} as const satisfies Record<string, StockItemFormField>

export function toStockItemFormValues(item: StockItem): StockItemFormValues {
  return {
    code: item.code ?? "",
    name: item.name,
    brand: item.brand ?? "",
    model: item.model ?? "",
    category: item.category ?? "",
    description: item.description ?? "",
    supplierId: item.supplier?.id ?? "",
    costCents: item.costPrice === null ? null : toCents(item.costPrice),
    saleCents: item.salePrice === null ? null : toCents(item.salePrice),
    initialStock: "",
    minimumStock: String(item.minimumStock),
    location: item.location ?? "",
  }
}

const textOrNull = (value: string) => value.trim() || null
const moneyOrNull = (cents: number | null) => (cents === null ? null : fromCents(cents))

function basePayload(kind: StockItemKind, values: StockItemFormValues): StockItemPayload {
  return {
    cod: values.code.trim(),
    nome: values.name.trim(),
    desc: textOrNull(values.description),
    ...(kind === "part"
      ? { marcaCompativel: textOrNull(values.brand), modeloCompativel: textOrNull(values.model) }
      : { categoria: textOrNull(values.category) }),
    fornecedorId: values.supplierId || null,
    precoCusto: moneyOrNull(values.costCents),
    precoVenda: moneyOrNull(values.saleCents),
    estoqueMinimo: Number(values.minimumStock || 0),
    localizacao: textOrNull(values.location),
  }
}

export function toCreateStockItemPayload(kind: StockItemKind, values: StockItemFormValues, includeInitialStock: boolean): CreateStockItemPayload {
  const initialStock = Number(values.initialStock || 0)
  return { ...basePayload(kind, values), ...(includeInitialStock && initialStock > 0 ? { estoqueInicial: initialStock } : {}) }
}

const payloadFields = [
  "cod", "nome", "desc", "marcaCompativel", "modeloCompativel", "categoria",
  "fornecedorId", "precoCusto", "precoVenda", "estoqueMinimo", "localizacao",
] as const satisfies readonly (keyof StockItemPayload)[]

// envia só o que mudou; o saldo nunca faz parte da edição
export function toUpdateStockItemPayload(kind: StockItemKind, item: StockItem, values: StockItemFormValues): UpdateStockItemPayload | null {
  const next = basePayload(kind, values)
  const current = basePayload(kind, toStockItemFormValues(item))
  const payload: UpdateStockItemPayload = {}
  const copyIfChanged = <Field extends (typeof payloadFields)[number]>(field: Field) => {
    if (next[field] !== current[field]) payload[field] = next[field]
  }
  payloadFields.forEach(copyIfChanged)
  return Object.keys(payload).length > 0 ? payload : null
}
