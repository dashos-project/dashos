import { CalendarDays, User } from "lucide-react"
import { cn } from "../../lib/utils"
import type { ServiceOrderDetail } from "../../types/service-order"
import { formatTimestampDate } from "../../utils/iso-date"
import { ServiceOrderKindBadge } from "./ServiceOrderBadges"
import { ServiceOrderDetailSection } from "./ServiceOrderDetailSection"
import { boxClasses, compactSplitCellClasses, compactSplitRowClasses, NotInformed, ReviewItem, splitCellClasses, splitRowClasses, valueClasses } from "./ServiceOrderInfo"

function equipmentName(equipment: ServiceOrderDetail["equipment"]) {
  return [equipment.brand, equipment.model].filter(Boolean).join(" ") || equipment.type
}

function accessoryItems(accessories: string) {
  return accessories.split(/[;\n]/).map((item) => item.trim()).filter(Boolean)
}

export function ServiceOrderOverviewTab({ order }: { order: ServiceOrderDetail }) {
  const { client, equipment } = order
  const accessories = equipment.accessories ? accessoryItems(equipment.accessories) : []

  return (
    <div className="grid min-w-0 gap-3 min-[768px]:gap-4 @min-[720px]/tab:grid-cols-2">
      {order.stage === "cancelado" && (
        <ServiceOrderDetailSection className="@min-[720px]/tab:col-span-2" id="overview-cancellation" title="Cancelamento">
          <ReviewItem className={boxClasses} label="Motivo do cancelamento">
            {order.cancelReason ? <p className={cn(valueClasses, "whitespace-pre-line")}>{order.cancelReason}</p> : <NotInformed />}
          </ReviewItem>
        </ServiceOrderDetailSection>
      )}

      <ServiceOrderDetailSection id="overview-identification" title="Identificação">
        <div className={cn(boxClasses, splitRowClasses)}>
          <ReviewItem className={splitCellClasses} label="Cliente">
            <p className={valueClasses}>{client.name}</p>
          </ReviewItem>
          <ReviewItem className={splitCellClasses} label="Equipamento">
            <p className={valueClasses}>{equipmentName(equipment)}</p>
          </ReviewItem>
        </div>

        <ReviewItem className={boxClasses} label="Acessórios">
          {accessories.length > 0 ? (
            <ul className={cn(valueClasses, "flex list-disc flex-col gap-0.5 pl-5")}>
              {accessories.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
            </ul>
          ) : <NotInformed />}
        </ReviewItem>

        {/* Ocupa a sobra de altura do card para alinhar sua base à do card Serviço, ao lado. */}
        <ReviewItem className={cn(boxClasses, "flex-1")} label="Fotos do equipamento">
          <NotInformed>Nenhuma foto registrada nesta OS</NotInformed>
        </ReviewItem>
      </ServiceOrderDetailSection>

      <ServiceOrderDetailSection id="overview-service" title="Serviço">
        <div className={cn(boxClasses, compactSplitRowClasses)}>
          <ReviewItem className={compactSplitCellClasses} label="Tipo de OS">
            <ServiceOrderKindBadge className="w-fit min-w-[104px] px-3 py-1 text-[13px] leading-[normal] font-semibold" kind={order.kind} />
          </ReviewItem>
          <ReviewItem className={compactSplitCellClasses} label="Prazo de entrega">
            {order.deadline ? (
              <p className={cn(valueClasses, "flex items-center gap-1")}>
                <CalendarDays aria-hidden="true" className="flex-none" size={16} />
                {formatTimestampDate(order.deadline)}
              </p>
            ) : <NotInformed />}
          </ReviewItem>
        </div>

        <div className={cn(boxClasses, "flex min-w-0 items-center gap-4")}>
          <span aria-hidden="true" className="grid size-12 flex-none place-items-center rounded-lg bg-regal-blue-primary text-white">
            <User size={22} strokeWidth={1.6} />
          </span>
          <ReviewItem className="flex-1" label="Técnico">
            {order.technician ? <p className={valueClasses}>{order.technician.name}</p> : <NotInformed />}
          </ReviewItem>
        </div>

        <ReviewItem className={boxClasses} label="Descrição do problema">
          {order.problem ? <p className={cn(valueClasses, "whitespace-pre-line")}>{order.problem}</p> : <NotInformed />}
        </ReviewItem>

        <ReviewItem className={boxClasses} label="Observações internas">
          {order.internalNotes ? <p className={cn(valueClasses, "whitespace-pre-line")}>{order.internalNotes}</p> : <NotInformed />}
        </ReviewItem>
      </ServiceOrderDetailSection>
    </div>
  )
}
