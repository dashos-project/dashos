import { z } from "zod"
import type { MovementKind, StockItemKind } from "../../types/stock"
import { parseIsoDate, todayIsoDate } from "../../utils/iso-date"
import { adjustmentDifference, formatUnits } from "../../utils/stock"
import { MAX_STOCK_QUANTITY } from "./stock-item-form-schema"

const NOTES_MAX_LENGTH = 500
const INTEGER_PATTERN = /^\d+$/

export interface MovementFormContext {
  movementKind: MovementKind
  // saldo do item selecionado (null enquanto nenhum item foi escolhido)
  currentStock: number | null
  itemActive: boolean
  // dia de cadastro do item: a API não aceita lançamentos anteriores a ele
  minDate: string | null
  reasonIds: readonly number[]
  // no ajuste com um único motivo possível para o sentido da diferença, o motivo é definido automaticamente
  autoReason: boolean
}

export function movementFormSchemaFor({ movementKind, currentStock, itemActive, minDate, reasonIds, autoReason }: MovementFormContext) {
  return z.object({
    movementKind: z.enum(["entry", "exit", "adjustment"]),
    itemKind: z.enum(["part", "product"]),
    itemId: z.string().min(1, "Selecione o item."),
    quantity: z.string().trim(),
    costCents: z.number().int().nonnegative().nullable(),
    updateCost: z.boolean(),
    supplierId: z.string(),
    date: z.string(),
    reasonId: z.string(),
    notes: z.string().trim().max(NOTES_MAX_LENGTH, `Use no máximo ${NOTES_MAX_LENGTH} caracteres.`),
  }).superRefine((values, context) => {
    const issue = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message })
    const quantity = values.quantity

    if (quantity === "") issue("quantity", movementKind === "adjustment" ? "Informe a quantidade contada." : "Informe a quantidade.")
    else if (!INTEGER_PATTERN.test(quantity)) issue("quantity", "Use apenas números inteiros.")
    else if (Number(quantity) > MAX_STOCK_QUANTITY) issue("quantity", `Use no máximo ${MAX_STOCK_QUANTITY.toLocaleString("pt-BR")}.`)
    else if (movementKind !== "adjustment" && Number(quantity) === 0) issue("quantity", "Informe uma quantidade maior que zero.")
    else if (movementKind === "exit" && currentStock !== null && Number(quantity) > currentStock) {
      issue("quantity", currentStock > 0 ? `A saída excede o estoque disponível (${formatUnits(currentStock)}).` : "O item está sem estoque disponível.")
    } else if (movementKind === "adjustment" && currentStock !== null && adjustmentDifference(currentStock, Number(quantity)) === 0) {
      issue("quantity", "A contagem é igual ao saldo do sistema. Não há ajuste a registrar.")
    } else if (movementKind === "adjustment" && currentStock !== null && !itemActive && Number(quantity) > currentStock) {
      // a API não aceita entradas em itens inativos; o ajuste para baixo continua permitido
      issue("quantity", "Item inativo: reative-o para registrar um ajuste que aumente o saldo.")
    }

    if (movementKind === "entry" && values.costCents === null) issue("costCents", "Informe o custo unitário.")

    const date = parseIsoDate(values.date)
    if (!date) issue("date", "Informe a data da movimentação.")
    else if (values.date > todayIsoDate()) issue("date", "A data não pode ser futura.")
    else if (minDate && values.date < minDate) issue("date", "A data não pode ser anterior ao cadastro do item.")

    if (!autoReason && !reasonIds.includes(Number(values.reasonId))) issue("reasonId", "Selecione o motivo.")
  })
}

export type MovementFormValues = {
  movementKind: MovementKind
  itemKind: StockItemKind
  itemId: string
  quantity: string
  costCents: number | null
  updateCost: boolean
  supplierId: string
  date: string
  reasonId: string
  notes: string
}

export type MovementFormField = keyof MovementFormValues

export function emptyMovementForm(itemKind: StockItemKind): MovementFormValues {
  return {
    movementKind: "entry",
    itemKind,
    itemId: "",
    quantity: "",
    costCents: null,
    updateCost: false,
    supplierId: "",
    date: todayIsoDate(),
    reasonId: "",
    notes: "",
  }
}

export const movementApiFields = {
  quantidade: "quantity",
  custoUnitario: "costCents",
  fornecedorId: "supplierId",
  dtMovimentacao: "date",
  tipoMovimentacaoId: "reasonId",
  obs: "notes",
  pecaId: "itemId",
  produtoId: "itemId",
} as const satisfies Record<string, MovementFormField>

// a data escolhida recebe o horário atual: lançamentos do mesmo dia mantêm a ordem em que foram registrados
export function movementInstant(isoDate: string, now = new Date()) {
  const date = parseIsoDate(isoDate)
  if (!date) return undefined
  date.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds())
  return (date > now ? now : date).toISOString()
}
