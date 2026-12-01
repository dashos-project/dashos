export type StockItemKind = "part" | "product"

// derivada de saldo e estoque mínimo (sem coluna própria na API)
export type StockLevel = "normal" | "low" | "out"

export type StockItemSort = "name-asc" | "name-desc" | "code-asc" | "code-desc" | "stock-asc" | "stock-desc"

export interface StockItem {
  id: string
  kind: StockItemKind
  code: string | null
  name: string
  description: string | null
  // peças: marca e modelo compatíveis; produtos: categoria
  brand: string | null
  model: string | null
  category: string | null
  supplier: { id: string, name: string } | null
  costPrice: number | null
  salePrice: number | null
  currentStock: number
  minimumStock: number
  location: string | null
  active: boolean
  createdAt: string
}

export interface StockSummary {
  total: number
  available: number
  outOfStock: number
  lowStock: number
  units: number
  totalCost: number
  itemsWithoutCost: number
  saleValue: number
  itemsWithoutPrice: number
}

export type MovementDirection = "in" | "out"

// tb_tipo_movimentacao: cada tipo é também o motivo (Compra, Perda / avaria, Ajuste de entrada...)
export interface MovementType {
  id: number
  name: string
  direction: MovementDirection
  description: string | null
  manual: boolean
}

// agrupamento exibido ao usuário: os ajustes são tipos de entrada/saída cujo nome identifica a correção de inventário
export type MovementKind = "entry" | "exit" | "adjustment"

export interface StockMovement {
  id: string
  item: { kind: StockItemKind, id: string, code: string | null, name: string }
  type: { id: number, name: string, direction: MovementDirection }
  quantity: number
  unitCost: number | null
  totalCost: number
  supplier: { id: string, name: string } | null
  user: { id: string, name: string }
  serviceOrder: { id: string, code: string } | null
  sale: { id: string, number: number } | null
  notes: string | null
  date: string
}

export type MovementSort = "date-desc" | "date-asc"
