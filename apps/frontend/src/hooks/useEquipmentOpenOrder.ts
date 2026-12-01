import { useEffect, useState } from "react"
import { listEquipmentServiceOrders } from "../services/service-orders-api"
import type { ServiceOrder } from "../types/service-order"

export type EquipmentOpenOrder =
  | { status: "idle" | "checking" | "available" | "unknown" }
  | { status: "in-use", orderCode: string }

interface CheckResult {
  equipmentId: string
  result: EquipmentOpenOrder
}

// Mesma regra da criação de OS na API (preparar-criacao-os): o equipamento fica indisponível enquanto tiver uma OS
// que não esteja finalizada nem cancelada. Etapa desconhecida (null) conta como em andamento, como na API.
function isOpen(order: ServiceOrder) {
  return order.stage !== "finalizado" && order.stage !== "cancelado"
}

// Antecipa no formulário o conflito que a API devolve (409) ao criar a OS. A API continua sendo a garantia final:
// se a consulta falhar, o resultado é "unknown" e nada é bloqueado.
export function useEquipmentOpenOrder(equipmentId: string): EquipmentOpenOrder {
  const [check, setCheck] = useState<CheckResult | null>(null)

  useEffect(() => {
    if (!equipmentId) return
    const controller = new AbortController()

    listEquipmentServiceOrders(equipmentId, controller.signal)
      .then((orders) => {
        const open = orders.find(isOpen)
        setCheck({ equipmentId, result: open ? { status: "in-use", orderCode: open.code } : { status: "available" } })
      })
      .catch(() => {
        if (!controller.signal.aborted) setCheck({ equipmentId, result: { status: "unknown" } })
      })

    return () => controller.abort()
  }, [equipmentId])

  if (!equipmentId) return { status: "idle" }
  if (check?.equipmentId !== equipmentId) return { status: "checking" }
  return check.result
}

export function equipmentInUseMessage(openOrder: EquipmentOpenOrder) {
  return openOrder.status === "in-use"
    ? `Este equipamento já está vinculado à ${openOrder.orderCode}, que está em andamento. Selecione outro equipamento para continuar.`
    : undefined
}
