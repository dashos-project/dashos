// Datas de calendário no formato "AAAA-MM-DD", interpretadas no fuso do navegador.
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

function pad(value: number) {
  return String(value).padStart(2, "0")
}

export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayIsoDate() {
  return toIsoDate(new Date())
}

export function parseIsoDate(value: string) {
  const match = ISO_DATE.exec(value)
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null
}

export function formatIsoDate(value: string) {
  const date = parseIsoDate(value)
  return date ? date.toLocaleDateString("pt-BR") : value
}

// O prazo informa apenas o dia; a API recebe o fim desse dia no fuso do navegador, porque exige um instante futuro
// e um prazo "para hoje" deve continuar válido durante todo o dia.
export function endOfDayInstant(value: string) {
  const date = parseIsoDate(value)
  if (!date) return null
  date.setHours(23, 59, 59, 0)
  return date.toISOString()
}

// Timestamps ISO completos da API (ex.: "2026-11-04T13:00:00.000Z"), exibidos no fuso do navegador.
export function formatTimestampDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("pt-BR")
}
