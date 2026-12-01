// Linha de um registro de pagamento: uma forma com o valor abatido do saldo. `valorRecebido` só é enviado
// em formas com troco (dinheiro), quando o cliente entrega mais que o valor da linha.
export interface PaymentLineInput {
  formaPagamentoId: number
  valor: number
  parcelas: number
  valorRecebido?: number
}

export interface PaymentSubmission {
  lines: PaymentLineInput[]
  // mesma chave em todas as tentativas do mesmo registro: a API não duplica um registro reenviado
  idempotencyKey: string
  // descrição de cada linha para exibição antes do envio (ex.: entrada na abertura da OS); não vai para a API
  labels: string[]
}

export interface PaymentRecord {
  id: string
  method: string
  amount: number
  received: number
  change: number
  installments: number
  date: string
  valid: boolean
}

export interface PaymentSummary {
  total: number
  paid: number
  balance: number
}
