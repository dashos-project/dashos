import { Wallet } from "lucide-react"
import { cn } from "../../lib/utils"
import type { SalePaymentItem, SaleTotals } from "../../types/sale"
import { formatCurrency } from "../../utils/format-currency"
import { ListEmptyState } from "../ListStatus"
import { ServiceOrderDetailSection } from "../service-orders/ServiceOrderDetailSection"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { formatSaleDateTime } from "./sale-format"

const headClasses = "h-11 px-3 py-0 text-sm whitespace-normal"
const cellClasses = "px-3 py-2.5 text-sm leading-5 [overflow-wrap:break-word]"
const statusClasses = "inline-flex items-center justify-center rounded-full bg-light-green-check-badge px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-green-check-badge"

function installmentsLabel(installments: number) {
  return installments > 1 ? `${installments}x` : "À vista"
}

function SummaryItem({ label, value, tone }: { label: string, value: number, tone: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border-[0.8px] border-botticcelli-blue px-4 py-3">
      <dt className="text-sm font-medium text-stratus-blue-primary">{label}</dt>
      <dd className={cn("m-0 text-lg font-bold whitespace-nowrap tabular-nums", tone)}>{formatCurrency(value)}</dd>
    </div>
  )
}

export function SalePaymentsTab({ payments, totals, canceled }: { payments: SalePaymentItem[], totals: SaleTotals, canceled: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 min-[768px]:gap-4">
      <ServiceOrderDetailSection id="sale-financial" title="Resumo financeiro">
        <dl className="m-0 grid gap-3 @min-[520px]/review:grid-cols-3">
          <SummaryItem label="Total da venda" tone="text-soft-black" value={totals.total} />
          <SummaryItem label="Valor pago" tone="text-green-check-badge" value={totals.paid} />
          <SummaryItem label="Saldo a pagar" tone={totals.balance > 0 && !canceled ? "text-amber-primary-badge" : "text-soft-black"} value={totals.balance} />
        </dl>
      </ServiceOrderDetailSection>

      <ServiceOrderDetailSection className="flex-1" id="sale-payments" title={`Pagamentos registrados (${payments.length})`}>
        {payments.length === 0 ? (
          <ListEmptyState description="Os recebimentos lançados nesta venda aparecerão aqui." icon={Wallet} title="Nenhum pagamento registrado" />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-xl border-[0.8px] border-gray-secondary @min-[640px]/review:block [&>[data-slot=table-container]]:overflow-visible">
              <Table className="table-fixed">
                <caption className="sr-only">Pagamentos registrados</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead className={cn(headClasses, "w-[20%]")} scope="col">Data</TableHead>
                    <TableHead className={headClasses} scope="col">Forma de pagamento</TableHead>
                    <TableHead className={cn(headClasses, "w-[12%] text-center")} scope="col">Parcelas</TableHead>
                    <TableHead className={cn(headClasses, "w-[16%] text-right")} scope="col">Valor pago</TableHead>
                    <TableHead className={cn(headClasses, "w-[13%] text-right")} scope="col">Troco</TableHead>
                    <TableHead className={cn(headClasses, "w-[16%] text-center")} scope="col">Situação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow className="odd:bg-grey-1" key={payment.id}>
                      <TableCell className={cn(cellClasses, "tabular-nums")}><time dateTime={payment.date}>{formatSaleDateTime(payment.date)}</time></TableCell>
                      <TableCell className={cn(cellClasses, "font-medium text-soft-black")}>{payment.paymentMethod}</TableCell>
                      <TableCell className={cn(cellClasses, "text-center")}>{installmentsLabel(payment.installments)}</TableCell>
                      <TableCell className={cn(cellClasses, "text-right font-semibold whitespace-nowrap tabular-nums")}>{formatCurrency(payment.amountPaid)}</TableCell>
                      <TableCell className={cn(cellClasses, "text-right whitespace-nowrap tabular-nums")}>
                        {payment.change > 0 ? formatCurrency(payment.change) : <span className="text-dark-gray-badge">—</span>}
                      </TableCell>
                      <TableCell className={cn(cellClasses, "text-center")}><span className={statusClasses}>{payment.status.name}</span></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul aria-label="Pagamentos registrados" className="m-0 flex list-none flex-col gap-2 p-0 @min-[640px]/review:hidden">
              {payments.map((payment) => (
                <li className="flex min-w-0 flex-col gap-2 rounded-xl border-[0.8px] border-gray-secondary p-3" key={payment.id}>
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="m-0 text-sm font-semibold text-soft-black">{payment.paymentMethod}</p>
                      <p className="m-0 text-xs text-dark-gray-badge tabular-nums">{formatSaleDateTime(payment.date)} · {installmentsLabel(payment.installments)}</p>
                    </div>
                    <span className={statusClasses}>{payment.status.name}</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-dark-gray-badge">{payment.change > 0 ? `Troco ${formatCurrency(payment.change)}` : ""}</span>
                    <span className="font-semibold text-stratus-blue-primary tabular-nums">{formatCurrency(payment.amountPaid)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </ServiceOrderDetailSection>
    </div>
  )
}
