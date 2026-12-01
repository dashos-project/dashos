export interface Service {
  id: number
  name: string
  description: string | null
  basePrice: number | null
  warrantyDays: number | null
  estimatedHours: number | null
  active: boolean
  // OS em que o serviço aparece; só a listagem informa (nulo nas respostas de criação e edição)
  serviceOrderCount: number | null
}
