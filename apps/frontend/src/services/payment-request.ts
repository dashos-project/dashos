import type { PaymentLineInput, PaymentSubmission } from "../types/payment"

// corpo único de registro de pagamento (venda avulsa, venda da OS, tela da OS e sinal na criação da OS)
export interface PaymentRequestBody {
  pagamentos: PaymentLineInput[]
  chaveIdempotencia: string
}

export function toPaymentRequestBody({ lines, idempotencyKey }: PaymentSubmission): PaymentRequestBody {
  return { pagamentos: lines, chaveIdempotencia: idempotencyKey }
}
