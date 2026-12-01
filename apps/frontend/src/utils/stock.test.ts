import { describe, expect, it } from "vitest"
import type { MovementType, StockMovement } from "../types/stock"
import {
  adjustmentDifference,
  balanceAfterExit,
  movementKindOf,
  movementOrigin,
  profitMargin,
  reasonsFor,
  saleCode,
  signedQuantity,
  stockLevel,
} from "./stock"

// espelho dos registros de tb_tipo_movimentacao usados pela API
const types: MovementType[] = [
  { id: 1, name: "Estoque inicial", direction: "in", description: null, manual: false },
  { id: 2, name: "Compra", direction: "in", description: null, manual: true },
  { id: 3, name: "Ajuste de entrada", direction: "in", description: null, manual: true },
  { id: 4, name: "Ajuste de saída", direction: "out", description: null, manual: true },
  { id: 5, name: "Devolução ao fornecedor", direction: "out", description: null, manual: true },
  { id: 6, name: "Perda / avaria", direction: "out", description: null, manual: true },
  { id: 7, name: "Uso interno", direction: "out", description: null, manual: true },
  { id: 8, name: "Saída por OS", direction: "out", description: null, manual: false },
  { id: 9, name: "Estorno de OS", direction: "in", description: null, manual: false },
  { id: 10, name: "Saída por venda", direction: "out", description: null, manual: false },
  { id: 11, name: "Estorno de venda", direction: "in", description: null, manual: false },
]

const ids = (list: MovementType[]) => list.map((type) => type.id)

describe("stockLevel", () => {
  it("classifica sem estoque quando o saldo é zero ou negativo", () => {
    expect(stockLevel(0, 5)).toBe("out")
    expect(stockLevel(-1, 0)).toBe("out")
  })

  it("classifica estoque baixo quando o saldo atinge o mínimo", () => {
    expect(stockLevel(5, 5)).toBe("low")
    expect(stockLevel(1, 5)).toBe("low")
  })

  it("classifica normal acima do mínimo ou sem mínimo definido", () => {
    expect(stockLevel(6, 5)).toBe("normal")
    expect(stockLevel(1, 0)).toBe("normal")
  })
})

describe("profitMargin", () => {
  it("calcula a margem sobre o preço de venda", () => {
    expect(profitMargin(60, 100)).toBe(40)
    expect(profitMargin(84.9, 129.9)).toBeCloseTo(34.64, 2)
  })

  it("retorna margem negativa quando o custo supera o preço", () => {
    expect(profitMargin(120, 100)).toBe(-20)
  })

  it("não calcula sem custo ou sem preço de venda positivo", () => {
    expect(profitMargin(null, 100)).toBeNull()
    expect(profitMargin(10, null)).toBeNull()
    expect(profitMargin(10, 0)).toBeNull()
  })
})

describe("balanceAfterExit", () => {
  it("subtrai a quantidade do saldo disponível", () => {
    expect(balanceAfterExit(15, 5)).toEqual({ balance: 10, exceeds: false })
  })

  it("sinaliza quando a saída excede o saldo sem exibir saldo negativo", () => {
    expect(balanceAfterExit(3, 5)).toEqual({ balance: 0, exceeds: true })
  })

  it("ignora quantidades ausentes ou inválidas", () => {
    expect(balanceAfterExit(15, null)).toEqual({ balance: 15, exceeds: false })
    expect(balanceAfterExit(15, 0)).toEqual({ balance: 15, exceeds: false })
  })
})

describe("adjustmentDifference", () => {
  it("retorna a diferença entre a contagem e o saldo do sistema", () => {
    expect(adjustmentDifference(15, 12)).toBe(-3)
    expect(adjustmentDifference(15, 20)).toBe(5)
    expect(adjustmentDifference(15, 15)).toBe(0)
  })

  it("não calcula sem contagem válida", () => {
    expect(adjustmentDifference(15, null)).toBeNull()
    expect(adjustmentDifference(15, -1)).toBeNull()
  })
})

describe("movementKindOf / reasonsFor", () => {
  it("agrupa os ajustes separadamente das entradas e saídas", () => {
    expect(movementKindOf({ name: "Ajuste de saída", direction: "out" })).toBe("adjustment")
    expect(movementKindOf({ name: "Compra", direction: "in" })).toBe("entry")
    expect(movementKindOf({ name: "Saída por OS", direction: "out" })).toBe("exit")
  })

  it("oferece apenas motivos manuais e nunca o estoque inicial", () => {
    expect(ids(reasonsFor(types, "entry"))).toEqual([2])
    expect(ids(reasonsFor(types, "exit"))).toEqual([5, 6, 7])
  })

  it("filtra o motivo do ajuste pelo sentido da diferença", () => {
    expect(ids(reasonsFor(types, "adjustment", "in"))).toEqual([3])
    expect(ids(reasonsFor(types, "adjustment", "out"))).toEqual([4])
    expect(ids(reasonsFor(types, "adjustment"))).toEqual([3, 4])
  })
})

describe("origem da movimentação", () => {
  const base: Pick<StockMovement, "type" | "serviceOrder" | "sale" | "quantity"> = {
    type: { id: 7, name: "Uso interno", direction: "out" },
    serviceOrder: null,
    sale: null,
    quantity: 3,
  }

  it("usa o motivo nos lançamentos manuais", () => {
    expect(movementOrigin(base)).toEqual({ label: "Uso interno", href: null })
  })

  it("aponta para a OS ou para a venda que gerou a movimentação", () => {
    expect(movementOrigin({ ...base, serviceOrder: { id: "os-1", code: "OS-000042" } })).toEqual({ label: "OS-000042", href: "/ordens-de-servico/os-1" })
    expect(movementOrigin({ ...base, sale: { id: "v-1", number: 17 } })).toEqual({ label: "VD-000017", href: "/vendas/v-1" })
    expect(saleCode(123456)).toBe("VD-123456")
  })

  it("aplica o sinal conforme o sentido do tipo", () => {
    expect(signedQuantity(base)).toBe(-3)
    expect(signedQuantity({ ...base, type: { id: 2, name: "Compra", direction: "in" } })).toBe(3)
  })
})
