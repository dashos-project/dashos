import type { StockItemKind } from "../../types/stock"

const kindParam: Record<StockItemKind, string> = { part: "peca", product: "produto" }

// filtros iniciais da lista de movimentações, vindos de "Ver movimentações" (Peças/Produtos) ou do detalhe de um item
export function movementsHref({ kind, itemId }: { kind?: StockItemKind, itemId?: string } = {}) {
  const params = new URLSearchParams()
  if (kind) params.set("tipoItem", kindParam[kind])
  if (kind && itemId) params.set("item", itemId)
  const query = params.toString()
  return query ? `/estoque/movimentacoes?${query}` : "/estoque/movimentacoes"
}

export function movementFiltersFrom(params: URLSearchParams): { kind: StockItemKind | null, itemId: string | null } {
  const value = params.get("tipoItem")
  const kind = value === "peca" ? "part" : value === "produto" ? "product" : null
  const itemId = params.get("item")
  return { kind, itemId: kind && itemId && /^[0-9a-f-]{36}$/i.test(itemId) ? itemId : null }
}

export function newMovementHref(kind?: StockItemKind | null) {
  return kind ? `/estoque/movimentacoes/nova?tipoItem=${kindParam[kind]}` : "/estoque/movimentacoes/nova"
}
