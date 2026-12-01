export type SaleStatus = "aberta" | "finalizada" | "cancelada"
export type SaleType = "A" | "O"
export type SaleSort =
  | "date-desc"
  | "date-asc"
  | "number-desc"
  | "number-asc"
  | "total-desc"
  | "total-asc"
  | "client-asc"
  | "client-desc"

export interface SaleClientSummary {
  id: string
  name: string
}

export interface SaleClientDetail {
  id: string
  name: string
  cpfCnpj?: string | null
  phone?: string | null
  email?: string | null
}

export interface SaleSellerSummary {
  id: string
  fullName: string
}

export interface SaleOsSummary {
  id: string
  number?: string | null
  code?: string | null
}

export interface SaleListItem {
  id: string
  code: string
  number: string
  type: SaleType
  status: SaleStatus
  date: string
  client: SaleClientSummary | null
  seller: SaleSellerSummary
  os: SaleOsSummary | null
  productCount: number
  subtotal: number
  discountTotal: number
  total: number
}

export interface SaleDetailItem {
  id: string
  productId: string
  name: string
  code: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface SalePaymentItem {
  id: string
  paymentMethod: string
  status: {
    id: number
    name: string
  }
  cashBoxId?: string | null
  amountPaid: number
  change: number
  installments: number
  date: string
}

export interface SaleTotals {
  os: number
  products: number
  subtotal: number
  discount: number
  total: number
  paid: number
  balance: number
}

export interface SaleActions {
  editable: boolean
  canRegisterPayment: boolean
  canCancel: boolean
}

export interface SaleDetailHeader {
  id: string
  code: string
  number: string
  type: SaleType
  status: SaleStatus
  date: string
  observations: string | null
  cancellationDate: string | null
  cancellationReason: string | null
  client: SaleClientDetail | null
  seller: SaleSellerSummary
  os: SaleOsSummary | null
}

export interface SaleDetail {
  sale: SaleDetailHeader
  products: SaleDetailItem[]
  payments: SalePaymentItem[]
  totals: SaleTotals
  actions: SaleActions
}

export interface SalesSummary {
  finalized: number
  revenue: number
  open: number
  canceled: number
}
