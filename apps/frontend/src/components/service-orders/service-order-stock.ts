import type { ServiceOrderDetailPart } from "../../types/service-order"

export interface RequiredPart {
  partId: string
  name: string
  quantity: number
}

export interface StockShortage {
  partId: string
  name: string
  required: number
  available: number
}

// A disponibilidade é o saldo físico registrado (`estoqueAtual`): peças de propostas e orçamentos não reservam estoque,
// a baixa só ocorre no consumo efetivo da OS. Peça sem saldo conhecido não entra na comparação.
export function stockShortages(parts: readonly RequiredPart[], stock: ReadonlyMap<string, number>): StockShortage[] {
  const required = new Map<string, RequiredPart>()
  for (const part of parts) {
    const current = required.get(part.partId)
    required.set(part.partId, current ? { ...current, quantity: current.quantity + part.quantity } : part)
  }
  return [...required.values()].flatMap((part) => {
    const available = stock.get(part.partId)
    if (available === undefined || available >= part.quantity) return []
    return [{ partId: part.partId, name: part.name, required: part.quantity, available }]
  })
}

// Limite de quantidade de uma peça no diagnóstico: o saldo físico atual, sem passar do limite do formulário. Peça sem
// saldo conhecido fica só com o limite do formulário; a validação definitiva continua sendo a da API.
export function partQuantityLimit(available: number | undefined, formMax: number) {
  return available === undefined ? formMax : Math.max(0, Math.min(available, formMax))
}

// Aumentos param no limite (sem forçar a redução de uma quantidade já acima dele); reduções seguem até o mínimo.
export function nextPartQuantity(current: number, requested: number, limit: number, min = 1) {
  if (requested > current) return Math.min(requested, Math.max(current, limit))
  return Math.max(requested, min)
}

// peças que a OS ainda vai consumir (uma remoção pendente sai do escopo se aprovada)
export function requiredOrderParts(parts: readonly ServiceOrderDetailPart[]): RequiredPart[] {
  return parts
    .filter((part) => part.situation !== "remocao_pendente")
    .map((part) => ({ partId: part.partId, name: part.name, quantity: part.quantity }))
}

export function stockShortageMessage(shortages: readonly StockShortage[]) {
  const list = shortages.map((item) => `${item.name} (${item.available} de ${item.required} uni.)`).join(", ")
  return `Estoque insuficiente para ${list}.`
}
