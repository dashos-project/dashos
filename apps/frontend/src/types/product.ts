export interface ProductItem {
  id: string
  code: string
  name: string
  salePrice: number | null
  currentStock: number
  active: boolean
}

export interface PaymentMethodItem {
  id: number
  name: string
  requiresChange: boolean
  allowsInstallments: boolean
  maxInstallments: number
  active: boolean
}
