import type { ServiceOrder } from "../../types/service-order"
import { formatTimestampDate } from "../../utils/iso-date"
import { isOverdue } from "../service-orders/service-order-stages"

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date: Date) {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  return day
}

// diferença em dias de calendário (fuso do navegador), independente do horário do prazo
function calendarDaysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS)
}

function byDeadline(a: ServiceOrder, b: ServiceOrder) {
  return Date.parse(a.deadline ?? "") - Date.parse(b.deadline ?? "")
}

function isActive(order: ServiceOrder) {
  return order.stage !== "finalizado" && order.stage !== "cancelado"
}

// OS em andamento com prazo ainda não vencido, da entrega mais próxima para a mais distante
export function upcomingDeliveries(orders: readonly ServiceOrder[], now = new Date()) {
  return orders
    .filter((order) => isActive(order) && order.deadline !== null && !isOverdue(order, now))
    .sort(byDeadline)
}

// Mesma regra de atraso dos KPIs; as mais atrasadas primeiro
export function overdueOrders(orders: readonly ServiceOrder[], now = new Date()) {
  return orders.filter((order) => isOverdue(order, now)).sort(byDeadline)
}

// O prazo vence no fim do dia combinado, então a OS atrasada já está ao menos um dia além dele.
export function daysLate(deadline: string, now = new Date()) {
  return Math.max(1, calendarDaysBetween(new Date(deadline), now))
}

export function deadlineLabel(deadline: string, now = new Date()) {
  const days = calendarDaysBetween(now, new Date(deadline))
  if (days === 0) return "Hoje"
  if (days === 1) return "Amanhã"
  return formatTimestampDate(deadline)
}
