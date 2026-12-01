import type { Address } from "../types/address"

export function addressLocationParts(address: Address) {
  const cityAndState = [address.city, address.state].filter(Boolean).join("/")
  return [address.district, cityAndState].filter((part): part is string => Boolean(part))
}

export function formatDistrict(address: Address) {
  return addressLocationParts(address).join(" • ")
}

const STREET_LINE_SEPARATOR = ", "

export function splitStreetLine(line: string | null) {
  const [street = "", number = "", ...complement] = line ? line.split(STREET_LINE_SEPARATOR) : []
  return { street, number, complement: complement.join(STREET_LINE_SEPARATOR) }
}

export function joinStreetLine(street: string, number: string, complement: string) {
  return [street, number, complement].map((part) => part.trim()).filter(Boolean).join(STREET_LINE_SEPARATOR) || null
}
