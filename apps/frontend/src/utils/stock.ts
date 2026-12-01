import type { MovementKind, MovementType, StockItemKind, StockLevel, StockMovement } from "../types/stock"
import { toCents } from "./money"

// Mesmo critério da API (GET /pecas/resumo e filtro situacaoEstoque): sem estoque com saldo 0;
// baixo quando há saldo, mas até o mínimo configurado; mínimo 0 significa "sem alerta".
export function stockLevel(currentStock: number, minimumStock: number): StockLevel {
  if (currentStock <= 0) return "out"
  if (minimumStock > 0 && currentStock <= minimumStock) return "low"
  return "normal"
}

// Margem sobre o preço de venda: (venda − custo) / venda. Sem preço de venda válido não há margem;
// sem custo informado também não, porque a margem seria sempre 100%.
export function profitMargin(costPrice: number | null, salePrice: number | null): number | null {
  if (salePrice === null || costPrice === null || salePrice <= 0 || costPrice < 0) return null
  const saleCents = toCents(salePrice)
  return ((saleCents - toCents(costPrice)) / saleCents) * 100
}

const percentFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 0 })

export function formatPercent(value: number) {
  return `${percentFormatter.format(value)}%`
}

export function formatUnits(quantity: number) {
  return `${quantity.toLocaleString("pt-BR")} ${Math.abs(quantity) === 1 ? "unidade" : "unidades"}`
}

export function formatShortUnits(quantity: number) {
  return `${quantity.toLocaleString("pt-BR")} uni`
}

// Saída: nunca deixa o saldo negativo. Quantidade inválida não altera o saldo exibido.
export function balanceAfterExit(currentStock: number, quantity: number | null) {
  if (quantity === null || !Number.isInteger(quantity) || quantity <= 0) return { balance: currentStock, exceeds: false }
  return { balance: Math.max(currentStock - quantity, 0), exceeds: quantity > currentStock }
}

// Ajuste: o usuário informa a contagem física; a diferença (positiva ou negativa) vira a quantidade da movimentação.
export function adjustmentDifference(currentStock: number, countedStock: number | null) {
  if (countedStock === null || !Number.isInteger(countedStock) || countedStock < 0) return null
  return countedStock - currentStock
}

const ADJUSTMENT_PATTERN = /\bajuste\b/

function normalizeName(name: string) {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
}

export function isAdjustmentType(type: Pick<MovementType, "name">) {
  return ADJUSTMENT_PATTERN.test(normalizeName(type.name))
}

export function isInitialStockType(type: Pick<MovementType, "name">) {
  return normalizeName(type.name).trim() === "estoque inicial"
}

export function movementKindOf(type: Pick<MovementType, "name" | "direction">): MovementKind {
  if (isAdjustmentType(type)) return "adjustment"
  return type.direction === "in" ? "entry" : "exit"
}

export const movementKindLabels: Record<MovementKind, string> = {
  entry: "Entrada",
  exit: "Saída",
  adjustment: "Ajuste",
}

// Motivos que o formulário oferece para cada tipo de lançamento manual. Os tipos vêm de tb_tipo_movimentacao:
// "Estoque inicial" é exclusivo do cadastro e os automáticos (OS/venda) já chegam com manual = false.
export function reasonsFor(types: readonly MovementType[], kind: MovementKind, direction?: "in" | "out") {
  return types.filter((type) => {
    if (!type.manual || isInitialStockType(type)) return false
    if (kind === "adjustment") return isAdjustmentType(type) && (direction === undefined || type.direction === direction)
    return !isAdjustmentType(type) && type.direction === (kind === "entry" ? "in" : "out")
  })
}

export function saleCode(number: number) {
  return `VD-${String(number).padStart(6, "0")}`
}

export interface MovementOrigin {
  label: string
  href: string | null
}

// A origem é o documento que gerou a movimentação (OS, venda) ou, nos lançamentos manuais, o próprio motivo.
export function movementOrigin(movement: Pick<StockMovement, "type" | "serviceOrder" | "sale">): MovementOrigin {
  if (movement.serviceOrder) return { label: movement.serviceOrder.code, href: `/ordens-de-servico/${movement.serviceOrder.id}` }
  if (movement.sale) return { label: saleCode(movement.sale.number), href: `/vendas/${movement.sale.id}` }
  return { label: movement.type.name, href: null }
}

export function signedQuantity(movement: Pick<StockMovement, "type" | "quantity">) {
  return movement.type.direction === "in" ? movement.quantity : -movement.quantity
}

export const stockItemLabels: Record<StockItemKind, { singular: string, plural: string, article: "a" | "o", path: string }> = {
  part: { singular: "peça", plural: "peças", article: "a", path: "/estoque/pecas" },
  product: { singular: "produto", plural: "produtos", article: "o", path: "/estoque/produtos" },
}

export function capitalize(text: string) {
  return text.charAt(0).toLocaleUpperCase("pt-BR") + text.slice(1)
}
