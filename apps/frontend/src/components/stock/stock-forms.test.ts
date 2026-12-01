import { describe, expect, it } from "vitest"
import type { StockItem } from "../../types/stock"
import { todayIsoDate } from "../../utils/iso-date"
import {
  emptyStockItemForm,
  stockItemFormSchemaFor,
  toCreateStockItemPayload,
  toStockItemFormValues,
  toUpdateStockItemPayload,
} from "./stock-item-form-schema"
import { emptyMovementForm, movementFormSchemaFor, movementInstant, type MovementFormContext, type MovementFormValues } from "./stock-movement-form-schema"

const part: StockItem = {
  id: "8b6f7f2e-3c1d-4c55-9a3e-2f1b5c7d9e01",
  kind: "part",
  code: "PEC-000001",
  name: "Tela iPhone 11",
  description: null,
  brand: "Apple",
  model: "iPhone 11",
  category: null,
  supplier: null,
  costPrice: 180,
  salePrice: 320,
  currentStock: 15,
  minimumStock: 5,
  location: "Gaveta A3",
  active: true,
  createdAt: "2026-01-10T12:00:00.000Z",
}

function fieldErrors(result: { success: boolean, error?: { issues: { path: PropertyKey[], message: string }[] } }) {
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]))
}

describe("cadastro de peça/produto", () => {
  it("exige código, nome, custo e estoque mínimo", () => {
    const errors = fieldErrors(stockItemFormSchemaFor("part").safeParse(emptyStockItemForm))
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(["code", "name", "costCents", "minimumStock"]))
    expect(errors).not.toHaveProperty("saleCents")
  })

  it("exige categoria e preço de venda apenas para produtos", () => {
    const values = { ...emptyStockItemForm, code: "7891234567890", name: "Película 3D", costCents: 500, minimumStock: "2" }
    expect(stockItemFormSchemaFor("part").safeParse(values).success).toBe(true)
    const errors = fieldErrors(stockItemFormSchemaFor("product").safeParse(values))
    expect(Object.keys(errors).sort()).toEqual(["category", "saleCents"])
  })

  it("aceita código de barras e rejeita espaços no código", () => {
    const base = { ...emptyStockItemForm, name: "Bateria", costCents: 100, minimumStock: "1" }
    expect(stockItemFormSchemaFor("part").safeParse({ ...base, code: "7891234567890" }).success).toBe(true)
    expect(fieldErrors(stockItemFormSchemaFor("part").safeParse({ ...base, code: "PEC 01" }))).toHaveProperty("code")
  })

  it("envia o estoque inicial somente quando informado no cadastro completo", () => {
    const values = { ...toStockItemFormValues(part), initialStock: "8" }
    expect(toCreateStockItemPayload("part", values, true)).toMatchObject({ cod: "PEC-000001", precoCusto: 180, estoqueInicial: 8 })
    expect(toCreateStockItemPayload("part", values, false)).not.toHaveProperty("estoqueInicial")
    expect(toCreateStockItemPayload("part", { ...values, initialStock: "0" }, true)).not.toHaveProperty("estoqueInicial")
  })

  it("envia na edição apenas os campos alterados e nunca o saldo", () => {
    const values = toStockItemFormValues(part)
    expect(toUpdateStockItemPayload("part", part, values)).toBeNull()
    expect(toUpdateStockItemPayload("part", part, { ...values, saleCents: 34990, location: "" })).toEqual({ precoVenda: 349.9, localizacao: null })
  })
})

describe("movimentação de estoque", () => {
  const context = (overrides: Partial<MovementFormContext> = {}): MovementFormContext => ({
    movementKind: "exit",
    currentStock: 15,
    itemActive: true,
    minDate: "2026-01-10",
    reasonIds: [5, 6, 7],
    autoReason: false,
    ...overrides,
  })
  const values = (overrides: Partial<MovementFormValues> = {}): MovementFormValues => ({
    ...emptyMovementForm("part"),
    movementKind: "exit",
    itemId: part.id,
    quantity: "5",
    reasonId: "6",
    ...overrides,
  })
  const validate = (ctx: MovementFormContext, input: MovementFormValues) => fieldErrors(movementFormSchemaFor(ctx).safeParse(input))

  it("bloqueia saída maior que o saldo disponível", () => {
    expect(validate(context(), values())).toEqual({})
    expect(validate(context(), values({ quantity: "16" }))).toHaveProperty("quantity")
  })

  it("bloqueia ajuste sem diferença e ajuste positivo em item inativo", () => {
    const adjustment = context({ movementKind: "adjustment", reasonIds: [3], autoReason: true })
    expect(validate(adjustment, values({ movementKind: "adjustment", quantity: "15", reasonId: "" }))).toHaveProperty("quantity")
    expect(validate(adjustment, values({ movementKind: "adjustment", quantity: "18", reasonId: "" }))).toEqual({})
    expect(validate({ ...adjustment, itemActive: false }, values({ movementKind: "adjustment", quantity: "18", reasonId: "" }))).toHaveProperty("quantity")
  })

  it("exige custo unitário na entrada e motivo compatível com o tipo", () => {
    const entry = context({ movementKind: "entry", reasonIds: [2] })
    const errors = validate(entry, values({ movementKind: "entry", reasonId: "6", costCents: null }))
    expect(Object.keys(errors).sort()).toEqual(["costCents", "reasonId"])
  })

  it("rejeita data futura e data anterior ao cadastro do item", () => {
    expect(validate(context(), values({ date: "2999-01-01" }))).toHaveProperty("date")
    expect(validate(context(), values({ date: "2026-01-09" }))).toHaveProperty("date")
    expect(validate(context(), values({ date: todayIsoDate() }))).toEqual({})
  })

  it("combina a data escolhida com o horário atual sem gerar instante futuro", () => {
    const now = new Date(2026, 10, 16, 14, 30, 0)
    expect(new Date(movementInstant("2026-11-10", now) ?? "").getDate()).toBe(10)
    expect(movementInstant("2026-11-16", now)).toBe(now.toISOString())
    expect(movementInstant("data inválida", now)).toBeUndefined()
  })
})
