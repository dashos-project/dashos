// Soma valores monetários em centavos para não acumular erros de ponto flutuante (0,1 + 0,2).
export function sumMoney(values: readonly number[]) {
  return values.reduce((total, value) => total + Math.round(value * 100), 0) / 100
}

export function toCents(value: number) {
  return Math.round(value * 100)
}

export function fromCents(cents: number) {
  return cents / 100
}

// Divide um valor em parcelas inteiras de centavos; a sobra fica na primeira parcela (apenas informativo).
export function splitInstallments(cents: number, count: number) {
  if (count < 1 || cents <= 0) return []
  const base = Math.floor(cents / count)
  return Array.from({ length: count }, (_, index) => (index === 0 ? cents - base * (count - 1) : base))
}
