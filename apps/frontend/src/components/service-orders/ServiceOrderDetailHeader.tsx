import { CalendarCheck, CalendarDays, CalendarX, NotepadText } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { ServiceOrderDetail } from "../../types/service-order"
import { formatTimestampDate } from "../../utils/iso-date"
import { serviceOrderStatusLabel } from "./service-order-stages"
import { ServiceOrderKindBadge, ServiceOrderStageBadge } from "./ServiceOrderBadges"

export const detailCardClasses = "min-w-0 rounded-2xl border-[0.8px] border-neutral-blue bg-white shadow-[0_3px_10px_rgb(0_0_0_/_5%)]"

const badgeClasses = "min-w-[96px] whitespace-nowrap px-3 py-1 text-xs leading-4 font-semibold min-[768px]:text-[13px]"

// Em OS encerrada o prazo deixa de ser relevante e o campo passa a mostrar a data efetiva de encerramento registrada
// pela API: a entrega ao cliente (dataRetirada) na finalizada e o cancelamento (dataCancelamento) na cancelada.
function keyDateContent(order: ServiceOrderDetail) {
  if (order.stage === "finalizado") return { label: "OS finalizada em", date: order.deliveredAt, icon: CalendarCheck, missing: "Data não registrada" }
  if (order.stage === "cancelado") return { label: "OS cancelada em", date: order.canceledAt, icon: CalendarX, missing: "Data não registrada" }
  return { label: "Prazo de entrega", date: order.deadline, icon: CalendarDays, missing: "Não definido" }
}

function KeyDate({ order, className }: { order: ServiceOrderDetail, className?: string }) {
  const { label, date, icon: Icon, missing } = keyDateContent(order)

  return (
    <div className={cn("flex min-w-0 flex-col items-end gap-1 text-right min-[640px]:items-center min-[640px]:text-center", className)}>
      <span className="text-xs leading-4 text-dark-gray-badge">{label}</span>
      <span className="inline-flex items-center gap-1 rounded-md border-[0.8px] border-light-gray-badge px-2.5 py-0.5 text-[13px] leading-5 whitespace-nowrap text-soft-black">
        <Icon aria-hidden="true" className="flex-none" size={14} />
        {date ? <time dateTime={date}>{formatTimestampDate(date)}</time> : <span className="italic">{missing}</span>}
      </span>
    </div>
  )
}

interface ServiceOrderDetailHeaderProps {
  order: ServiceOrderDetail
  // ações exibidas no próprio cabeçalho abaixo do desktop, onde não há o painel lateral de ações
  menu?: ReactNode
  flowActions?: ReactNode
}

// Número à esquerda, data no centro e status à direita. As colunas laterais têm a mesma fração para a data ficar
// centralizada no card. No mobile, número e prazo dividem a primeira linha, o status ocupa a segunda e o botão de
// ações a terceira, na largura toda; o grupo da direita usa `display: contents` para que badges e botão ocupem
// áreas próprias da grade.
export function ServiceOrderDetailHeader({ order, menu, flowActions }: ServiceOrderDetailHeaderProps) {
  return (
    <section aria-label="Informações essenciais da OS" className={cn(detailCardClasses, "flex flex-col gap-3 px-4 py-3 min-[768px]:px-5")}>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 [grid-template-areas:'code_date'_'badges_badges'_'menu_menu'] min-[640px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] min-[640px]:gap-x-5 min-[640px]:[grid-template-areas:'code_date_end']">
        <h2 className="m-0 flex min-w-0 items-center gap-2 text-lg leading-6 font-semibold text-stratus-blue-primary [grid-area:code] min-[768px]:text-xl">
          <NotepadText aria-hidden="true" className="flex-none" size={20} strokeWidth={1.6} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{order.code}</span>
        </h2>

        <KeyDate className="[grid-area:date]" order={order} />

        <div className="contents min-[640px]:flex min-[640px]:min-w-0 min-[640px]:flex-wrap min-[640px]:items-center min-[640px]:justify-end min-[640px]:gap-2 min-[640px]:[grid-area:end] min-[768px]:gap-3">
          <div className="flex min-w-0 flex-wrap items-center justify-start gap-2 [grid-area:badges] min-[640px]:justify-end min-[768px]:gap-3">
            <ServiceOrderKindBadge className={badgeClasses} kind={order.kind} />
            <ServiceOrderStageBadge className={badgeClasses} label={serviceOrderStatusLabel(order)} stage={order.stage} />
          </div>
          {menu && <div className="flex min-w-0 flex-col [grid-area:menu] min-[640px]:flex-none">{menu}</div>}
        </div>
      </div>

      {flowActions}
    </section>
  )
}
