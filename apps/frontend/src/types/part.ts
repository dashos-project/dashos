export interface PartOption {
  id: string
  code: string | null
  name: string
  // nulo: sem preço de venda cadastrado (o valor cobrado precisa ser informado)
  salePrice: number | null
  currentStock: number
  active: boolean
}
