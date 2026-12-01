import type { Equipment } from "../../types/equipment"
import type { Service } from "../../types/service"
import { sumMoney } from "../../utils/money"
import type { IdentificationField, ServiceField } from "./service-order-form-schema"

export const identificationFieldId = (field: IdentificationField) => `service-order-${field}`

export const serviceFieldId = (field: ServiceField) => `service-order-${field}`

export function equipmentLabel(item: Equipment) {
  const name = item.name || [item.brand, item.model].filter(Boolean).join(" ") || item.type
  return item.serialOrImei ? `${name} · ${item.serialOrImei}` : name
}

// Total calculado a partir do formulário, antes de a OS existir: cada serviço entra com quantidade 1 e o preço base,
// que é o valor que a API aplica ao criar a OS (serviços sem preço base não podem ser adicionados na abertura).
export function selectedServicesTotal(services: readonly Service[]) {
  return sumMoney(services.map((service) => service.basePrice ?? 0))
}

export function selectedServices(serviceIds: readonly number[], services: readonly Service[]) {
  return serviceIds.flatMap((id) => services.find((service) => service.id === id) ?? [])
}
