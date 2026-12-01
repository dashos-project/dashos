import { CalendarDays, CircleCheck, SquarePen, User } from "lucide-react"
import { useCallback, type ReactNode } from "react"
import { boxClasses, NotInformed, ReviewItem, splitCellClasses, splitRowClasses, valueClasses } from "./ServiceOrderInfo"
import type { ServiceOrderLookups } from "../../hooks/useServiceOrderLookups"
import { cn } from "../../lib/utils"
import type { Service } from "../../types/service"
import { ServiceOrderKindBadge } from "./ServiceOrderBadges"
import { formatIsoDate } from "../../utils/iso-date"
import { equipmentLabel, selectedServices, selectedServicesTotal } from "./service-order-fields"
import { SelectedServicesList } from "./SelectedServicesList"
import { toServiceOrderKind, type IdentificationValues, type ServiceValues } from "./service-order-form-schema"

const REVIEW_SERVICES_PAGE_SIZE = 5

interface ReviewSectionProps {
  id: string
  title: string
  onEdit: () => void
  editDisabled?: boolean
  children: ReactNode
}

function ReviewSection({ id, title, onEdit, editDisabled, children }: ReviewSectionProps) {
  const headingId = `${id}-title`
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-4 rounded-2xl border-[0.8px] border-gray-secondary">
      <div className="flex min-w-0 items-center justify-between gap-3 rounded-t-2xl bg-light-gray-primary px-4 py-3 min-[768px]:px-5 min-[768px]:py-3.5">
        <h3 className="m-0 flex min-w-0 items-center gap-2 text-base leading-[normal] font-semibold text-soft-black" id={headingId}>
          <CircleCheck aria-hidden="true" className="flex-none fill-green-check-badge text-white" size={20} />
          {title}
        </h3>
        <button
          aria-label={`Editar ${title.toLocaleLowerCase("pt-BR")}`}
          className="inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-md bg-light-green-oil-badge px-3 text-[13px] leading-[normal] font-semibold text-stratus-blue-primary transition-colors hover:bg-botticcelli-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-60 min-[768px]:h-8 min-[768px]:px-2"
          disabled={editDisabled}
          id={`${id}-edit`}
          onClick={onEdit}
          type="button"
        >
          <SquarePen aria-hidden="true" size={16} />
          Editar
        </button>
      </div>
      <div className="@container/review flex min-w-0 flex-col gap-4 px-4 pb-4 min-[768px]:gap-6 min-[768px]:px-6 min-[768px]:pb-6">{children}</div>
    </section>
  )
}

function PhotoPreview({ file }: { file: File }) {
  // URL criada e revogada pelo próprio <img>, como na galeria do cadastro de equipamento
  const attachPreview = useCallback((image: HTMLImageElement | null) => {
    if (!image) return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <img alt={file.name} className="h-[69px] w-20 rounded-md border-[0.8px] border-light-gray-badge bg-light-gray-primary object-cover" ref={attachPreview} />
}

interface ServiceOrderReviewProps {
  identification: IdentificationValues
  service: ServiceValues
  lookups: ServiceOrderLookups
  onEdit: (step: "identification" | "service") => void
  onRemoveService: (service: Service) => void
  disabled?: boolean
  servicesError?: string
}

export function ServiceOrderReview({ identification, service, lookups, onEdit, onRemoveService, disabled, servicesError }: ServiceOrderReviewProps) {
  const client = lookups.clients.find((item) => item.id === identification.clientId)
  const equipment = lookups.equipments.find((item) => item.id === identification.equipmentId)
  const technician = lookups.technicians.find((item) => item.id === service.technicianId)
  const kind = toServiceOrderKind(service.kind)
  const services = selectedServices(service.serviceIds, lookups.services)

  return (
    <div className="flex min-w-0 flex-col gap-4 min-[768px]:gap-5">
      <ReviewSection editDisabled={disabled} id="review-identification" onEdit={() => onEdit("identification")} title="Identificação">
        <div className={cn(boxClasses, splitRowClasses)}>
          <ReviewItem className={splitCellClasses} label="Cliente">
            {client ? <p className={valueClasses}>{client.name}</p> : <NotInformed />}
          </ReviewItem>
          <ReviewItem className={splitCellClasses} label="Equipamento">
            {equipment ? <p className={valueClasses}>{equipmentLabel(equipment)}</p> : <NotInformed />}
          </ReviewItem>
          <ReviewItem className={splitCellClasses} label="Acessórios">
            {identification.accessories.trim()
              ? <p className={cn(valueClasses, "whitespace-pre-wrap")}>{identification.accessories}</p>
              : <NotInformed />}
          </ReviewItem>
        </div>

        <ReviewItem className={boxClasses} label="Fotos do equipamento">
          {identification.photos.length > 0 ? (
            <ul aria-label="Fotos anexadas" className="m-0 flex list-none flex-wrap gap-4 p-0 min-[768px]:gap-6">
              {identification.photos.map((file) => (
                <li key={`${file.name}-${file.size}-${file.lastModified}`}><PhotoPreview file={file} /></li>
              ))}
            </ul>
          ) : <p className={cn(valueClasses, "italic")}>Nenhuma foto anexada</p>}
        </ReviewItem>
      </ReviewSection>

      <ReviewSection editDisabled={disabled} id="review-service" onEdit={() => onEdit("service")} title="Serviço">
        <div className={cn(boxClasses, splitRowClasses)}>
          <ReviewItem className={splitCellClasses} label="Tipo de OS">
            {kind ? (
              <ServiceOrderKindBadge className="w-fit min-w-[104px] px-3 py-1 text-[13px] leading-[normal] font-semibold" kind={kind} />
            ) : <NotInformed />}
          </ReviewItem>
          <ReviewItem className={splitCellClasses} label="Prazo de entrega">
            {service.deadline ? (
              <p className={cn(valueClasses, "flex items-center gap-1")}>
                <CalendarDays aria-hidden="true" className="flex-none" size={16} />
                {formatIsoDate(service.deadline)}
              </p>
            ) : <NotInformed />}
          </ReviewItem>
          <div className={cn(splitCellClasses, "flex min-w-0 items-center gap-4")}>
            <span aria-hidden="true" className="grid size-[52px] flex-none place-items-center rounded-lg bg-regal-blue-primary text-white">
              <User size={22} strokeWidth={1.6} />
            </span>
            <ReviewItem className="flex-1" label="Técnico">
              {technician ? <p className={valueClasses}>{technician.name}</p> : <NotInformed />}
            </ReviewItem>
          </div>
        </div>

        <ReviewItem className={boxClasses} label="Descrição do problema">
          {service.problem.trim() ? <p className={cn(valueClasses, "whitespace-pre-line")}>{service.problem.trim()}</p> : <NotInformed />}
        </ReviewItem>

        {kind === "Serviço" && (
          <ReviewItem className={boxClasses} label="Serviços adicionados">
            {services.length > 0 ? (
              <SelectedServicesList
                price={(item) => item.basePrice}
                className="border-0 px-0 py-0 min-[768px]:px-4"
                label="Serviços adicionados"
                onRemove={disabled ? undefined : onRemoveService}
                pageSize={REVIEW_SERVICES_PAGE_SIZE}
                services={services}
                total={{ label: "Total de serviços", value: selectedServicesTotal(services) }}
              />
            ) : <NotInformed />}
            {servicesError && <p className="m-0 text-[13px] leading-[18px] text-danger-primary" role="alert">{servicesError}</p>}
          </ReviewItem>
        )}

        <ReviewItem className={boxClasses} label="Observações internas">
          {service.notes.trim() ? <p className={cn(valueClasses, "whitespace-pre-line")}>{service.notes.trim()}</p> : <NotInformed />}
        </ReviewItem>
      </ReviewSection>
    </div>
  )
}
