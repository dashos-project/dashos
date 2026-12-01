import type { Address } from "./address"

export type ClientPersonType = "PF" | "PJ"

export interface ClientAddress extends Address {
  logradouro: string | null
  number: string | null
  complement: string | null
  postalCode: string | null
}

export interface Client {
  id: string
  name: string
  personType: ClientPersonType
  document: string | null
  address: ClientAddress
  primaryPhone: string | null
  secondaryPhone: string | null
  email: string | null
  notes: string | null
  active: boolean
  // OS em que o cliente aparece; só a listagem informa (nulo nas respostas de criação e edição)
  serviceOrderCount: number | null
}
