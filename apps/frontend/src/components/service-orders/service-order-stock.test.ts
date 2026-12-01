import { describe, expect, it } from "vitest"
import { nextPartQuantity, partQuantityLimit } from "./service-order-stock"

const FORM_MAX = 1000

describe("partQuantityLimit", () => {
  it("usa o saldo físico como limite", () => {
    expect(partQuantityLimit(3, FORM_MAX)).toBe(3)
  })

  it("trata saldo zerado ou negativo como limite zero", () => {
    expect(partQuantityLimit(0, FORM_MAX)).toBe(0)
    expect(partQuantityLimit(-2, FORM_MAX)).toBe(0)
  })

  it("não passa do limite do formulário", () => {
    expect(partQuantityLimit(5000, FORM_MAX)).toBe(FORM_MAX)
  })

  it("sem saldo conhecido, mantém só o limite do formulário", () => {
    expect(partQuantityLimit(undefined, FORM_MAX)).toBe(FORM_MAX)
  })
})

describe("nextPartQuantity", () => {
  it("aumenta enquanto houver saldo", () => {
    expect(nextPartQuantity(2, 3, 3)).toBe(3)
  })

  it("não aumenta além do saldo disponível", () => {
    expect(nextPartQuantity(3, 4, 3)).toBe(3)
  })

  it("não aumenta quando o saldo é zero", () => {
    expect(nextPartQuantity(1, 2, 0)).toBe(1)
  })

  it("permite reduzir uma quantidade que já está acima do saldo", () => {
    expect(nextPartQuantity(5, 4, 2)).toBe(4)
  })

  it("não aumenta uma quantidade que já está acima do saldo", () => {
    expect(nextPartQuantity(5, 6, 2)).toBe(5)
  })

  it("não deixa a quantidade abaixo do mínimo", () => {
    expect(nextPartQuantity(1, 0, 3)).toBe(1)
    expect(nextPartQuantity(1, -3, 3)).toBe(1)
  })
})
