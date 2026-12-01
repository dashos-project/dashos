import { BadgeDollarSign, CircleAlert, SquarePen, Trash2 } from "lucide-react"
import { useState } from "react"
import { cn } from "../../lib/utils"
import type { PaymentSubmission } from "../../types/payment"
import { formatCurrency } from "../../utils/format-currency"
import { sumMoney } from "../../utils/money"
import { PaymentModal } from "../payments/PaymentModal"
import { ENTRY_SECTION_ID, entryTotal } from "./service-order-entry"

const actionClasses = "inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-md px-3 text-[13px] leading-[normal] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60 min-[768px]:h-8 min-[768px]:px-2"

interface ServiceOrderEntrySectionProps {
  entry: PaymentSubmission | null
  orderTotal: number
  disabled?: boolean
  onChange: (entry: PaymentSubmission | null) => void
}

// Sinal opcional da OS de Serviço: fica só no formulário até "Criar OS", quando a API grava a OS, a venda e os
// pagamentos na mesma transação. Não é salvo no rascunho local.
export function ServiceOrderEntrySection({ entry, orderTotal, disabled = false, onChange }: ServiceOrderEntrySectionProps) {
  const [open, setOpen] = useState(false)
  const total = entry ? entryTotal(entry) : 0
  const exceeds = entry !== null && total > orderTotal
  const headingId = `${ENTRY_SECTION_ID}-title`

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col rounded-2xl border-[0.8px] border-gray-secondary" id={ENTRY_SECTION_ID}>
      <div className={cn("flex min-w-0 flex-wrap items-center justify-between gap-3 bg-light-gray-primary px-4 py-3 min-[768px]:px-5", entry ? "rounded-t-2xl" : "rounded-2xl")}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="m-0 flex items-center gap-2 text-base leading-[normal] font-semibold text-soft-black" id={headingId} tabIndex={-1}>
            <BadgeDollarSign aria-hidden="true" className="flex-none text-stratus-blue-primary" size={18} />
            Entrada <span className="font-normal text-dark-gray-badge">(opcional)</span>
          </h3>
          {!entry && <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge">Registre se o cliente pagar parte do valor na abertura. Sem entrada, a OS é criada normalmente.</p>}
        </div>
        {entry ? (
          <div className="flex flex-wrap gap-2">
            <button className={`${actionClasses} bg-light-green-oil-badge text-stratus-blue-primary hover:bg-botticcelli-blue`} disabled={disabled} onClick={() => setOpen(true)} type="button">
              <SquarePen aria-hidden="true" size={16} />
              Editar entrada
            </button>
            <button className={`${actionClasses} text-danger-primary hover:bg-light-danger`} disabled={disabled} onClick={() => onChange(null)} type="button">
              <Trash2 aria-hidden="true" size={16} />
              Remover
            </button>
          </div>
        ) : (
          <button
            className={`${actionClasses} border-[0.8px] border-regal-blue-primary bg-white text-regal-blue-primary hover:bg-light-gray-primary`}
            disabled={disabled || orderTotal <= 0}
            onClick={() => setOpen(true)}
            type="button"
          >
            Registrar entrada
          </button>
        )}
      </div>

      {entry && (
        <div className="flex min-w-0 flex-col gap-3 px-4 pt-1 pb-4 min-[768px]:px-5">
          <dl className="m-0 flex flex-col">
            {entry.lines.map((line, index) => (
              <div className="flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-3" key={index}>
                <dt className="min-w-0 text-sm text-soft-black [overflow-wrap:anywhere]">
                  {entry.labels[index]}
                  {line.valorRecebido !== undefined && (
                    <span className="block text-xs text-dark-gray-badge">
                      Recebido {formatCurrency(line.valorRecebido)} · troco {formatCurrency(sumMoney([line.valorRecebido, -line.valor]))}
                    </span>
                  )}
                </dt>
                <dd className="m-0 text-sm font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(line.valor)}</dd>
              </div>
            ))}
            <div className="flex min-w-0 items-center justify-between gap-4 pt-3">
              <dt className="text-sm font-semibold text-soft-black">Total da entrada</dt>
              <dd className="m-0 text-base font-bold whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(total)}</dd>
            </div>
          </dl>
          {exceeds && (
            <p className="m-0 flex items-start gap-2 rounded-lg bg-light-amber-badge px-3 py-2 text-sm text-amber-primary-badge" role="alert">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 flex-none" />
              <span className="min-w-0">A entrada ({formatCurrency(total)}) passou do valor da OS ({formatCurrency(orderTotal)}) depois da alteração dos serviços. Edite ou remova a entrada.</span>
            </p>
          )}
        </div>
      )}

      {open && (
        <PaymentModal
          amountLabel="Valor da entrada"
          defaultAmount={null}
          description="Registre a entrada paga pelo cliente na abertura da OS. Ela será lançada na venda da OS quando a OS for criada."
          initialLines={entry?.lines}
          mode="register"
          onOpenChange={setOpen}
          onSubmit={(submission) => {
            onChange(submission)
            return Promise.resolve(true)
          }}
          open
          pending={false}
          submitLabel={entry ? "Salvar entrada" : "Adicionar entrada"}
          summary={{ total: orderTotal, paid: 0, balance: orderTotal }}
        />
      )}
    </section>
  )
}
