import { CalendarDays, ClipboardList } from "lucide-react"
import { Link } from "react-router"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { ServiceOrder } from "../../types/service-order"
import { formatTimestampDate } from "../../utils/iso-date"
import { ListErrorState } from "../ListStatus"
import { MissingValue } from "../MissingValue"
import { daysLate } from "./dashboard-orders"

interface OverdueOrdersPanelProps {
  orders: ServiceOrder[]
  loading: boolean
  error: ApiError | null
  onRetry: () => void
}

function OverdueOrderCard({ order }: { order: ServiceOrder }) {
  const late = order.deadline === null ? null : daysLate(order.deadline)
  return (
    <article className="flex flex-none flex-col gap-2 rounded-lg border border-gray-secondary bg-white p-3 shadow-[0_3px_10px_rgb(0_0_0_/_5%)] min-[768px]:gap-2.5 min-[768px]:p-[14px] min-[768px]:max-[1839px]:gap-2 min-[768px]:max-[1839px]:p-4 min-[768px]:max-[1023px]:gap-1.5 min-[768px]:max-[1023px]:p-3.5 max-[767px]:gap-3 max-[767px]:p-[14px]">
      <header className="flex min-h-11 items-center justify-between gap-2 rounded-lg bg-light-danger px-[10px] py-[6px] min-[768px]:min-h-11 min-[768px]:px-3 min-[768px]:py-2 min-[768px]:max-[1839px]:min-h-10 min-[768px]:max-[1839px]:px-2 min-[768px]:max-[1839px]:py-0.5 min-[768px]:max-[1023px]:flex-wrap max-[767px]:items-start max-[767px]:p-[10px] min-[768px]:max-[1023px]:min-h-[38px] min-[768px]:max-[1023px]:py-0">
        <h3 className="m-0 inline-flex min-w-0 items-center gap-1 text-sm font-bold text-soft-black min-[768px]:text-[15px] min-[768px]:max-[1023px]:text-[13px]">
          <ClipboardList aria-hidden="true" className="flex-none" size={16} />
          <Link className="min-w-0 text-soft-black no-underline [overflow-wrap:anywhere] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary" to={`/ordens-de-servico/${order.id}`}>#{order.code}</Link>
        </h3>
        {late !== null && <span className="whitespace-nowrap text-xs leading-[18px] text-danger-primary min-[768px]:text-[13px] min-[768px]:max-[1023px]:text-[12px]">{late} {late === 1 ? "dia" : "dias"} de atraso</span>}
      </header>
      <div className="min-w-0 rounded-lg border border-botticcelli-blue px-[10px] py-2 min-[768px]:px-3 min-[768px]:py-[10px] min-[768px]:max-[1839px]:px-1.5 min-[768px]:max-[1839px]:py-1.5 min-[1280px]:max-[1839px]:py-[7px]">
        <h4 className="m-0 mb-1 text-[13px] font-medium leading-[17px] text-stratus-blue-primary min-[768px]:text-sm min-[768px]:leading-[18px] min-[768px]:max-[1023px]:text-xs min-[768px]:max-[1023px]:leading-4">Cliente</h4>
        <p className="m-0 [overflow-wrap:break-word] text-[13px] leading-[18px] text-colors-black min-[768px]:text-sm min-[768px]:leading-5 min-[768px]:max-[1023px]:text-xs min-[768px]:max-[1023px]:leading-4">{order.client}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-botticcelli-blue py-0 max-[767px]:grid-cols-1 max-[767px]:gap-0 min-[768px]:py-0">
        <div className="min-w-0 border-0 px-[10px] py-2 min-[768px]:px-3 min-[768px]:py-[10px] min-[768px]:max-[1839px]:px-1.5 min-[768px]:max-[1839px]:py-1.5 min-[1280px]:max-[1839px]:py-[7px]">
          <h4 className="m-0 mb-1 text-[13px] font-medium leading-[17px] text-stratus-blue-primary min-[768px]:text-sm min-[768px]:leading-[18px] min-[768px]:max-[1023px]:text-xs min-[768px]:max-[1023px]:leading-4">Equipamento</h4>
          <p className="m-0 [overflow-wrap:break-word] text-[13px] leading-[18px] text-colors-black min-[768px]:text-sm min-[768px]:leading-5 min-[768px]:max-[1023px]:text-xs min-[768px]:max-[1023px]:leading-4">{order.equipment ?? <MissingValue />}</p>
        </div>
        <div className="relative min-w-0 border-0 px-[10px] py-2 before:absolute before:left-0 before:top-1/6 before:bottom-1/6 before:w-px before:bg-botticcelli-blue before:content-[''] max-[767px]:before:hidden max-[767px]:border-t max-[767px]:border-t-botticcelli-blue min-[768px]:px-3 min-[768px]:py-[10px] min-[768px]:max-[1839px]:px-1.5 min-[768px]:max-[1839px]:pl-2.5 min-[768px]:max-[1839px]:py-1.5 min-[1280px]:max-[1839px]:py-[7px] max-[1023px]:px-[10px] min-[768px]:max-[1023px]:px-1.5 min-[768px]:max-[1023px]:pl-2.5 min-[768px]:max-[1023px]:py-1.5">
          <h4 className="m-0 mb-1 text-[13px] font-medium leading-[17px] text-stratus-blue-primary min-[768px]:text-sm min-[768px]:leading-[18px] min-[768px]:max-[1023px]:text-xs min-[768px]:max-[1023px]:leading-4">Prazo de entrega</h4>
          <p className="m-0 inline-flex items-center gap-1 whitespace-nowrap text-[13px] leading-[18px] text-colors-black min-[768px]:text-sm min-[768px]:leading-5 min-[768px]:max-[1023px]:text-xs min-[768px]:max-[1023px]:leading-4"><CalendarDays aria-hidden="true" className="flex-none" size={14} />{order.deadline ? formatTimestampDate(order.deadline) : <MissingValue />}</p>
        </div>
      </div>
    </article>
  )
}

export function OverdueOrdersPanel({ orders, loading, error, onRetry }: OverdueOrdersPanelProps) {
  const visibleOrders = orders.slice(0, 10)
  const hasMore = orders.length > visibleOrders.length

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-[10px] [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:flex-none">
      <h2 className="m-0 text-xl leading-[26px] font-medium text-soft-black min-[768px]:max-[1279px]:text-[18px] min-[768px]:max-[1279px]:leading-[22px] min-[1280px]:text-[18px] min-[1280px]:leading-6 max-[767px]:text-[18px]" id="overdue-heading">Ordens de serviço atrasadas</h2>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-6 overflow-hidden rounded-xl border border-gray-secondary bg-white p-0 min-[768px]:max-[1839px]:rounded-[10px] min-[768px]:max-[1839px]:gap-2 max-[767px]:p-3 [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:flex-none">
        <div className="flex flex-none items-center justify-between gap-2.5 max-[767px]:gap-1.5 min-[768px]:mx-6 min-[768px]:mt-6 min-[768px]:max-[1279px]:mx-3 min-[768px]:max-[1279px]:mt-2 min-[1280px]:max-[1839px]:mx-6 min-[1280px]:max-[1839px]:mt-4">
          <span className="rounded-full bg-light-gray-primary px-2.5 py-1 text-xs leading-[18px] text-dark-gray-badge max-[767px]:px-2 max-[767px]:text-[11px] min-[768px]:px-3 min-[768px]:py-1.5 min-[768px]:max-[1839px]:px-2 min-[768px]:max-[1839px]:py-1 min-[768px]:max-[1839px]:text-[11px] min-[768px]:max-[1839px]:leading-4">{loading ? "Carregando…" : `${orders.length} ${orders.length === 1 ? "registro" : "registros"}`}</span>
          {hasMore && (
            <Link className="inline-flex min-h-8 items-center gap-[5px] whitespace-nowrap text-sm font-semibold text-stratus-blue-primary no-underline hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-stratus-blue-primary min-[768px]:max-[1839px]:min-h-7 min-[768px]:max-[1839px]:text-[13px] max-[767px]:min-h-[30px]" to="/ordens-de-servico">
              Ver mais
            </Link>
          )}
        </div>
        {loading ? (
          <div className="grid min-h-[180px] flex-1 place-items-center p-6 text-center text-sm text-dark-gray-badge" role="status">
            Carregando ordens de serviço atrasadas…
          </div>
        ) : error ? (
          <ListErrorState error={error} onRetry={onRetry} />
        ) : orders.length === 0 ? (
          <div className="grid min-h-[180px] flex-1 place-items-center p-6 text-center text-sm text-dark-gray-badge" role="status">
            Nenhuma ordem de serviço crítica.
          </div>
        ) : (
            <div className="min-[768px]:flex min-[768px]:min-h-0 min-[768px]:flex-1 min-[768px]:flex-col min-[768px]:pb-6 min-[768px]:max-[1839px]:pb-4 min-[768px]:max-[1279px]:pb-2 [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:flex-none">
            <div
              aria-label="Ordens de serviço críticas"
              className={`flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pl-0 min-[768px]:gap-6 min-[768px]:pt-0 min-[768px]:pr-[14px] min-[768px]:pl-6 min-[768px]:max-[1839px]:gap-3 min-[768px]:max-[1279px]:pr-2 min-[768px]:max-[1279px]:pl-[18px] min-[768px]:[scrollbar-width:auto] min-[768px]:[&::-webkit-scrollbar]:w-[10px] min-[768px]:[&::-webkit-scrollbar-track]:bg-transparent min-[768px]:[&::-webkit-scrollbar-thumb]:rounded-full min-[768px]:[&::-webkit-scrollbar-thumb]:bg-stratus-blue-primary [@media(min-width:768px)_and_(max-height:960px)]:pt-0 max-[767px]:[scrollbar-color:var(--stratus-blue-primary)_transparent] max-[767px]:[scrollbar-width:thin] max-[1279px]:flex-none max-[1279px]:max-h-[min(60dvh,480px)] [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:flex-none [@media(min-width:1024px)_and_(max-width:1599px)_and_(max-aspect-ratio:3/2)]:max-h-[min(60dvh,480px)]`}
              role="region"
              tabIndex={0}
            >
              {visibleOrders.map((order) => <OverdueOrderCard key={order.id} order={order} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
