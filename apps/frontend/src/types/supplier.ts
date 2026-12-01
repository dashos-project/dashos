import type { Address } from "./address"

export interface SupplierAddress extends Address {
  number?: string | null
  complement?: string | null
  cep?: string | null
}

export interface Supplier {
  id: string
  tradeName: string
  cnpj: string | null
  address: SupplierAddress
  phone: string | null
  email: string | null
  notes: string | null
  contactPerson: string | null
  active: boolean
}
