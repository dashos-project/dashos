import { useEffect, useState } from "react"
import { getSalesRevenue } from "../services/sales-api"
import { sumMoney } from "../utils/money"

export interface DailyRevenue {
  serviceOrders: number
  products: number
  total: number
}

type DailyRevenueState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success", revenue: DailyRevenue }

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date.toISOString()
}

// Faturamento do dia por tipo de venda: vendas de OS e vendas avulsas de produtos finalizadas a partir de 00:00 (fuso
// do navegador), com o mesmo critério do indicador "Faturamento" da listagem de vendas.
export function useDailyRevenue() {
  const [state, setState] = useState<DailyRevenueState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()
    const dataInicio = startOfToday()
    Promise.all([
      getSalesRevenue({ tipo: "O", dataInicio }, controller.signal),
      getSalesRevenue({ tipo: "A", dataInicio }, controller.signal),
    ]).then(
      ([serviceOrders, products]) => setState({ status: "success", revenue: { serviceOrders, products, total: sumMoney([serviceOrders, products]) } }),
      () => {
        if (!controller.signal.aborted) setState({ status: "error" })
      },
    )
    return () => controller.abort()
  }, [])

  return state
}
