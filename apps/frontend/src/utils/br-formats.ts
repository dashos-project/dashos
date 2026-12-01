import { formatCurrency } from "./format-currency"

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "")
}

function applyPattern(digits: string, pattern: string) {
  let result = ""
  let index = 0

  for (const char of pattern) {
    if (index >= digits.length) break
    if (char === "0") {
      result += digits[index]
      index += 1
    } else {
      result += char
    }
  }

  return result
}

export function formatCpfCnpj(value: string) {
  const digits = digitsOnly(value).slice(0, 14)
  return digits.length <= 11
    ? applyPattern(digits, "000.000.000-00")
    : applyPattern(digits, "00.000.000/0000-00")
}

export function formatCnpj(value: string) {
  return applyPattern(digitsOnly(value).slice(0, 14), "00.000.000/0000-00")
}

export function formatPhone(value: string) {
  const digits = digitsOnly(value).slice(0, 11)
  return digits.length <= 10
    ? applyPattern(digits, "(00) 0000-0000")
    : applyPattern(digits, "(00) 00000-0000")
}

export function displayCpfCnpj(value: string) {
  const length = digitsOnly(value).length
  return length === 11 || length === 14 ? formatCpfCnpj(value) : value
}

export function displayPhone(value: string) {
  const length = digitsOnly(value).length
  return length === 10 || length === 11 ? formatPhone(value) : value
}

export function formatCep(value: string) {
  return applyPattern(digitsOnly(value).slice(0, 8), "00000-000")
}

function hasRepeatedDigits(digits: string) {
  return /^(\d)\1+$/.test(digits)
}

function checkDigit(digits: string, weights: number[]) {
  const sum = weights.reduce((total, weight, index) => total + Number(digits[index]) * weight, 0)
  const remainder = sum % 11
  return remainder < 2 ? 0 : 11 - remainder
}

export function isValidCpf(value: string) {
  const digits = digitsOnly(value)
  if (digits.length !== 11 || hasRepeatedDigits(digits)) return false

  const first = checkDigit(digits, [10, 9, 8, 7, 6, 5, 4, 3, 2])
  const second = checkDigit(digits, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
  return first === Number(digits[9]) && second === Number(digits[10])
}

export function isValidCnpj(value: string) {
  const digits = digitsOnly(value)
  if (digits.length !== 14 || hasRepeatedDigits(digits)) return false

  const first = checkDigit(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  const second = checkDigit(digits, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  return first === Number(digits[12]) && second === Number(digits[13])
}

export function getPhoneError(value: string) {
  const digits = digitsOnly(value)
  if (digits.length < 10) return "Informe o DDD e o número completo."
  if (digits.length === 11 && digits[2] !== "9") return "Celulares com 11 dígitos começam com 9 após o DDD."
  return undefined
}

// Além de 15 dígitos o valor em centavos perde precisão ao ser convertido para Number.
const MAX_CURRENCY_DIGITS = 15

export function formatCurrencyInput(value: string) {
  const digits = digitsOnly(value).replace(/^0+(?=\d)/, "").slice(0, MAX_CURRENCY_DIGITS)
  return digits ? formatCurrency(Number(digits) / 100) : ""
}
