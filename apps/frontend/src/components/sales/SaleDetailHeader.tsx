import { Ban, BadgeDollarSign, CalendarDays, ShoppingBag } from "lucide-react"
import { cn } from "../../lib/utils"
import type { SaleDetail } from "../../types/sale"
import { formatCurrency } from "../../utils/format-currency"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { detailCardClasses } from "../service-orders/ServiceOrderDetailHeader"
import { formatSaleDateTime } from "./sale-format"
import { SaleStatusBadge, SaleTypeBadge } from "./SaleBadges"

interface SaleDetailHeaderProps {
  sale: SaleDetail["sale"]
  totals: SaleDetail["totals"]
  canRegisterPayment: boolean
  canCancel: boolean
  disabled: boolean
  onRegisterPayment: () => void
  onCancel: () => void
}

const badgeClasses = "min-w-[96px] px-3 py-1 text-xs font-semibold min-[768px]:text-[13px]"

// Código e data à esquerda, valor no centro e situação à direita, com as colunas laterais de mesma fração para o
// valor ficar centralizado. No mobile o valor divide a primeira linha com o código e os badges vão para a segunda.
export function SaleDetailHeader({ sale, totals, canRegisterPayment, canCancel, disabled, onRegisterPayment, onCancel }: SaleDetailHeaderProps) {
  const showBalance = sale.status === "aberta" && totals.balance > 0

  return (
    <section aria-label="Informações essenciais da venda" className={cn(detailCardClasses, "flex flex-col gap-3 px-4 py-3 min-[768px]:px-5 min-[768px]:py-4")}>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 [grid-template-areas:'code_total'_'badges_badges'] min-[640px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] min-[640px]:gap-x-5 min-[640px]:[grid-template-areas:'code_total_badges']">
        <div className="flex min-w-0 flex-col gap-1 [grid-area:code]">
          <h2 className="m-0 flex min-w-0 items-center gap-2 text-lg leading-6 font-semibold text-stratus-blue-primary min-[768px]:text-xl">
            <ShoppingBag aria-hidden="true" className="flex-none" size={20} strokeWidth={1.6} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{sale.code}</span>
          </h2>
          <p className="m-0 inline-flex items-center gap-1 text-[13px] leading-5 text-dark-gray-badge">
            <CalendarDays aria-hidden="true" className="flex-none" size={14} />
            <time dateTime={sale.date}>{formatSaleDateTime(sale.date)}</time>
          </p>
        </div>

        <div className="flex min-w-0 flex-col items-end gap-0.5 text-right [grid-area:total] min-[640px]:items-center min-[640px]:text-center">
          <span className="text-xs leading-4 text-dark-gray-badge">Total da venda</span>
          <span className={cn("text-xl leading-7 font-bold whitespace-nowrap tabular-nums min-[768px]:text-2xl", sale.status === "cancelada" ? "text-dark-gray-badge line-through" : "text-stratus-blue-primary")}>
            {formatCurrency(totals.total)}
          </span>
          {showBalance && (
            <span className="text-xs leading-4 font-medium whitespace-nowrap text-amber-primary-badge">Saldo a pagar {formatCurrency(totals.balance)}</span>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-start gap-2 [grid-area:badges] min-[640px]:justify-end min-[768px]:gap-3">
          <SaleTypeBadge className={badgeClasses} type={sale.type} />
          <SaleStatusBadge className={badgeClasses} status={sale.status} />
        </div>
      </div>

      {(canRegisterPayment || canCancel) && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t-[0.8px] border-light-gray-badge pt-3">
          {canCancel && (
            <button
              className={cn(secondaryActionClasses, "border-danger-primary text-danger-primary hover:bg-light-danger disabled:cursor-not-allowed disabled:opacity-60")}
              disabled={disabled}
              onClick={onCancel}
              type="button"
            >
              <Ban aria-hidden="true" size={18} />
              Cancelar venda
            </button>
          )}
          {canRegisterPayment && (
            <button
              className={cn(primaryActionClasses, "disabled:cursor-not-allowed disabled:opacity-60")}
              disabled={disabled}
              onClick={onRegisterPayment}
              type="button"
            >
              <BadgeDollarSign aria-hidden="true" size={18} />
              Registrar pagamento
            </button>
          )}
        </div>
      )}
    </section>
  )
}
