import type { PaymentSubmission } from "../../types/payment"
import { sumMoney } from "../../utils/money"

export const ENTRY_SECTION_ID = "service-order-entry"

export function entryTotal(entry: PaymentSubmission) {
  return sumMoney(entry.lines.map((line) => line.valor))
}
