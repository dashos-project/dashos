import type { SaleStatus, SaleType } from "../../types/sale"

export const saleStatusLabels: Record<SaleStatus, string> = {
  aberta: "Em aberto",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
}

export const saleTypeLabels: Record<SaleType, string> = {
  A: "Avulsa",
  O: "Venda de OS",
}

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

// Timestamps ISO da API exibidos com data e hora no fuso do navegador.
export function formatSaleDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date)
}
