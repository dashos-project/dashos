import { Eye, EyeOff, Search, SearchX, SquarePen, Wrench } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { Service } from "../../types/service"
import { formatCurrency } from "../../utils/format-currency"
import { ComingSoonButton } from "../ComingSoonButton"
import { CountBadge } from "../CountBadge"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { MissingValue } from "../MissingValue"
import { StatusBadge } from "../StatusBadge"
import { TablePagination } from "../TablePagination"
import { TruncatedText } from "../TruncatedText"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
import { highlightedCardClasses, highlightedRowClasses, highlightTransitionClasses } from "../ui/record-highlight"

interface ServicesTableProps {
  services: Service[]
  pageSize: number
  onCapacityChange: (capacity: number | null) => void
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  onClearSearch: () => void
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  hasRecords: boolean
  highlightedId?: string | null
  onEdit: (service: Service) => void
  onToggleActive: (service: Service) => void
}

const VIEWPORT_FIT_QUERY = "(min-width: 1280px)"
const DEFAULT_ROW_HEIGHT = 62
const MIN_ROW_HEIGHT = 56
const MAX_ROW_HEIGHT = 68
const MIN_ROWS = 3
const MAX_ROWS = 12

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function fitRows(bodyHeight: number) {
  const rows = clamp(Math.ceil(bodyHeight / MAX_ROW_HEIGHT), MIN_ROWS, MAX_ROWS)
  return { rows, rowHeight: clamp(Math.floor(bodyHeight / rows), MIN_ROW_HEIGHT, MAX_ROW_HEIGHT) }
}

function formatDays(days: number) {
  return days === 1 ? "1 dia" : `${days} dias`
}

function formatEstimatedTime(hours: number) {
  if (hours % 24 === 0) return formatDays(hours / 24)
  return hours === 1 ? "1 hora" : `${hours} horas`
}

const densityClasses = "[--services-head-h:61px] [--services-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--services-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--services-pagination-h:60px]"

const headClasses = "h-(--services-head-h) px-3 py-0 text-sm whitespace-normal @min-[1200px]/services:px-5 @min-[1200px]/services:text-base"
const cellClasses = "px-3 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1200px]/services:px-6"

function WarrantyBadge({ days }: { days: number }) {
  return (
    <span className="inline-flex items-center justify-center rounded-2xl bg-light-green-oil-badge px-3.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-stratus-blue-primary">
      {formatDays(days)}
    </span>
  )
}

const actionButtonClasses = "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

interface ServiceActionsProps {
  service: Service
  onEdit: (service: Service) => void
  onToggleActive: (service: Service) => void
  className?: string
}

function ServiceActions({ service, onEdit, onToggleActive, className }: ServiceActionsProps) {
  const ToggleIcon = service.active ? EyeOff : Eye
  return (
    <div className={cn("flex items-center gap-[10px]", className)}>
      <ComingSoonButton className="size-8 rounded-lg text-regal-blue-primary" label={`Visualizar ${service.name}`}>
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </ComingSoonButton>
      <button aria-label={`Editar ${service.name}`} className={actionButtonClasses} onClick={() => onEdit(service)} type="button">
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      <button
        aria-label={`${service.active ? "Desativar" : "Reativar"} ${service.name}`}
        className={actionButtonClasses}
        onClick={() => onToggleActive(service)}
        title={service.active ? "Desativar" : "Reativar"}
        type="button"
      >
        <ToggleIcon aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
    </div>
  )
}

function CardDetail({ label, children, className }: { label: ReactNode, children: ReactNode, className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-medium text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-1 text-[13px] leading-[18px] text-colors-black [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

export function ServicesTable({ services, pageSize, onCapacityChange, page, pageCount, onPageChange, onClearSearch, loading, error, onRetry, hasRecords, onEdit, onToggleActive, highlightedId = null }: ServicesTableProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(VIEWPORT_FIT_QUERY).matches)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)
  const rowHeight = fitsViewport ? fittedRowHeight : DEFAULT_ROW_HEIGHT
  const tableHeight = `calc(var(--services-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--services-pagination-h))` }

  useEffect(() => {
    const query = window.matchMedia(VIEWPORT_FIT_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      setFitsViewport(event.matches)
      if (!event.matches) onCapacityChange(null)
    }

    query.addEventListener("change", handleChange)
    return () => query.removeEventListener("change", handleChange)
  }, [onCapacityChange])

  useEffect(() => {
    const card = cardRef.current
    if (!fitsViewport || !card) return

    const observer = new ResizeObserver(() => {
      const styles = getComputedStyle(card)
      const headHeight = parseFloat(styles.getPropertyValue("--services-head-h"))
      const paginationHeight = parseFloat(styles.getPropertyValue("--services-pagination-h"))
      const { rows, rowHeight: fitted } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(fitted)
      onCapacityChange(rows)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsViewport, onCapacityChange])

  return (
    <div
      className={cn("@container/services flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: `calc(var(--services-head-h) + var(--services-pagination-h) + ${MIN_ROWS * MIN_ROW_HEIGHT + 2}px)` } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando serviços…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : services.length === 0 ? (
        hasRecords ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhum serviço encontrado"
          />
        ) : (
          <ListEmptyState
            description="Os serviços cadastrados aparecerão aqui."
            icon={Wrench}
            style={statusStyle}
            title="Nenhum serviço encontrado."
          />
        )
      ) : (
        <>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[920px]/services:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Serviços</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[17%] @min-[1400px]/services:w-[14%]")} scope="col">Nome do serviço</TableHead>
                  <TableHead className={headClasses} scope="col">Descrição</TableHead>
                  <TableHead className={cn(headClasses, "w-[104px] text-center @min-[1200px]/services:w-[128px] @min-[1400px]/services:w-[12%]")} scope="col">Valor base</TableHead>
                  <TableHead className={cn(headClasses, "w-[92px] text-center @min-[1200px]/services:w-[112px] @min-[1400px]/services:w-[10%]")} scope="col">Garantia</TableHead>
                  <TableHead className={cn(headClasses, "w-[92px] text-center @min-[1200px]/services:w-[120px] @min-[1400px]/services:w-[11.5%]")} scope="col">Prazo de conserto</TableHead>
                  <TableHead className={cn(headClasses, "w-[136px] px-2 text-center whitespace-nowrap @min-[1200px]/services:w-[156px] @min-[1200px]/services:px-2 @min-[1400px]/services:w-[max(156px,11%)]")} scope="col">Qtd por OS</TableHead>
                  <TableHead className={cn(headClasses, "w-[96px] text-center @min-[1200px]/services:w-[120px] @min-[1400px]/services:w-[10%]")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[136px] text-center @min-[1200px]/services:w-[148px] @min-[1400px]/services:w-[10%]")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((service) => (
                  <TableRow className={cn(highlightTransitionClasses, String(service.id) === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={service.id} key={service.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}>
                      <TruncatedText className="text-colors-black" lines={2} text={service.name} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      {service.description ? <TruncatedText className="text-colors-black" lines={2} text={service.description} /> : <MissingValue />}
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center whitespace-nowrap text-colors-black tabular-nums")}>
                      {service.basePrice === null ? <MissingValue /> : formatCurrency(service.basePrice)}
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      {service.warrantyDays === null ? <MissingValue /> : <WarrantyBadge days={service.warrantyDays} />}
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center text-colors-black")}>
                      {service.estimatedHours === null ? <MissingValue /> : formatEstimatedTime(service.estimatedHours)}
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <CountBadge count={service.serviceOrderCount} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <StatusBadge active={service.active} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <ServiceActions className="justify-center" service={service} onEdit={onEdit} onToggleActive={onToggleActive} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Serviços" className="m-0 grid list-none gap-3 p-3 @min-[600px]/services:grid-cols-2 @min-[920px]/services:hidden">
            {services.map((service) => (
              <li className="min-w-0" key={service.id}>
                <article className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, String(service.id) === highlightedId && highlightedCardClasses)} data-record-id={service.id}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="m-0 min-w-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{service.name}</h3>
                    <p className="m-0 flex-none text-base font-semibold whitespace-nowrap text-stratus-blue-primary tabular-nums">
                      <span className="sr-only">Valor base: </span>
                      {service.basePrice === null ? <MissingValue /> : formatCurrency(service.basePrice)}
                    </p>
                  </div>
                  <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge [overflow-wrap:break-word]">{service.description ?? <MissingValue />}</p>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-3">
                    <CardDetail label="Garantia">{service.warrantyDays === null ? <MissingValue /> : <WarrantyBadge days={service.warrantyDays} />}</CardDetail>
                    <CardDetail label="Prazo de conserto">{service.estimatedHours === null ? <MissingValue /> : formatEstimatedTime(service.estimatedHours)}</CardDetail>
                    <CardDetail label="Status"><StatusBadge active={service.active} className="w-[104px]" /></CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-secondary pt-2">
                    <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-stratus-blue-primary">
                      Ordens de serviço: <CountBadge count={service.serviceOrderCount} />
                    </p>
                    <ServiceActions service={service} onEdit={onEdit} onToggleActive={onToggleActive} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--services-pagination-h) flex-none px-3"
            label="Paginação dos serviços"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </>
      )}
    </div>
  )
}
