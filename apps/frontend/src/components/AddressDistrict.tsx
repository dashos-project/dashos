import type { Address } from "../types/address"
import { addressLocationParts } from "../utils/address"

export function AddressDistrict({ address }: { address: Address }) {
  return addressLocationParts(address).map((part, index) => (
    <span key={part}>
      {index > 0 && (
        <>
          <span aria-hidden="true"> • </span>
          <span className="sr-only">, </span>
        </>
      )}
      {part}
    </span>
  ))
}
