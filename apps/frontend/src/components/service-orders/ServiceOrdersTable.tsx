import { CalendarClock, ClipboardList, Search, SearchX, Smartphone, SquarePen, UserCog } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link } from "react-router"
import { ComingSoonButton } from "../ComingSoonButton"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { MissingValue } from "../MissingValue"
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
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { ServiceOrder } from "../../types/service-order"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { isOverdue, serviceOrderStatusLabel } from "./service-order-stages"
import { ServiceOrderKindBadge, ServiceOrderOverdueBadge, ServiceOrderStageBadge } from "./ServiceOrderBadges"

interface ServiceOrdersTableProps {
  orders: ServiceOrder[]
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
}

const VIEWPORT_FIT_QUERY = "(min-width: 1280px)"
const DEFAULT_ROW_HEIGHT = 62
const MIN_ROW_HEIGHT = 48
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

const densityClasses = "[--orders-head-h:61px] [--orders-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--orders-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--orders-pagination-h:60px]"
const headClasses = "h-(--orders-head-h) px-3 py-0 text-sm whitespace-normal @min-[1200px]/orders:px-6 @min-[1200px]/orders:text-base"
const cellClasses = "px-3 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1200px]/orders:px-6"
const badgeClasses = "w-full max-w-[104px] whitespace-nowrap px-1.5 py-1 text-[13px] leading-4 font-medium"
// Na tabela a faixa é um pseudo-elemento da primeira célula, porque `<tr>` não aceita arredondamento; ela não altera a
// largura das colunas e cobre o destaque de registro na lateral quando a OS em destaque também está atrasada.
// No card a sombra interna acompanha o arredondamento do próprio card.
const overdueCellEdgeClasses = "relative before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-xs before:bg-danger-primary"
const overdueCardEdgeClasses = "shadow-[inset_3px_0_0_var(--danger-primary)]"

function ServiceOrderValue({ value }: { value: ServiceOrder["value"] }) {
  return value === null
    ? <span className="text-dark-gray-badge italic">A definir</span>
    : <span className="whitespace-nowrap">{formatCurrency(value)}</span>
}

function ServiceOrderStatus({ order, className }: { order: ServiceOrder, className?: string }) {
  return <ServiceOrderStageBadge className={className} label={serviceOrderStatusLabel(order)} stage={order.stage} />
}

function ServiceOrderDeadline({ deadline }: { deadline: ServiceOrder["deadline"] }) {
  if (deadline === null) return <MissingValue />
  return <time className="whitespace-nowrap" dateTime={deadline}>{formatTimestampDate(deadline)}</time>
}

function OptionalText({ text, lines }: { text: string | null, lines?: 1 | 2 }) {
  if (text === null) return <MissingValue />
  return lines ? <TruncatedText lines={lines} text={text} /> : <>{text}</>
}

function ServiceOrderActions({ order, className }: { order: ServiceOrder, className?: string }) {
  return (
    <div className={cn("flex items-center gap-[10px]", className)}>
      <Link
        aria-label={`Visualizar ${order.code}`}
        className="inline-flex size-8 items-center justify-center rounded-lg text-regal-blue-primary transition-colors hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
        title="Visualizar"
        to={`/ordens-de-servico/${order.id}`}
      >
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </Link>
      <ComingSoonButton className="size-8 rounded-lg text-regal-blue-primary" label={`Editar ${order.code}`}>
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </ComingSoonButton>
    </div>
  )
}

function CardDetail({ icon, label, children }: { icon?: ReactNode, label: string, children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-0.5 inline-flex max-w-full items-start gap-[5px] leading-[18px] [&>svg]:mt-0.5 text-[13px] text-colors-black [overflow-wrap:break-word]">
        {icon}
        <span className="min-w-0">{children}</span>
      </dd>
    </div>
  )
}

export function ServiceOrdersTable({ orders, pageSize, onCapacityChange, page, pageCount, onPageChange, onClearSearch, loading, error, onRetry, hasRecords, highlightedId = null }: ServiceOrdersTableProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(VIEWPORT_FIT_QUERY).matches)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)
  const rowHeight = fitsViewport ? fittedRowHeight : DEFAULT_ROW_HEIGHT
  const tableHeight = `calc(var(--orders-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--orders-pagination-h))` }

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
      const headHeight = parseFloat(styles.getPropertyValue("--orders-head-h"))
      const paginationHeight = parseFloat(styles.getPropertyValue("--orders-pagination-h"))
      const { rows, rowHeight: fitted } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(fitted)
      onCapacityChange(rows)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsViewport, onCapacityChange])

  return (
    <div
      className={cn("@container/orders flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: `calc(var(--orders-head-h) + var(--orders-pagination-h) + ${MIN_ROWS * MIN_ROW_HEIGHT + 2}px)` } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando ordens de serviço…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : orders.length === 0 ? (
        hasRecords ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhuma ordem de serviço encontrada"
          />
        ) : (
          <ListEmptyState
            description="As ordens de serviço abertas aparecerão aqui."
            icon={ClipboardList}
            style={statusStyle}
            title="Nenhuma ordem de serviço cadastrada"
          />
        )
      ) : (
        <>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[880px]/orders:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Ordens de serviço</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[10%] @min-[1200px]/orders:w-[9%]")} scope="col">#OS</TableHead>
                  <TableHead className={cn(headClasses, "w-[12%] @min-[1200px]/orders:w-[14%]")} scope="col">Cliente</TableHead>
                  <TableHead className={cn(headClasses, "w-[13%] @min-[1200px]/orders:w-[14%]")} scope="col">Equipamento</TableHead>
                  <TableHead className={cn(headClasses, "w-[12%] text-center @min-[1200px]/orders:w-[10%]")} scope="col">Tipo de OS</TableHead>
                  <TableHead className={cn(headClasses, "w-[13%] text-center")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[11%]")} scope="col">Técnico</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Prazo de entrega</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Valor</TableHead>
                  <TableHead className={cn(headClasses, "w-[104px] text-center @min-[1200px]/orders:w-[122px]")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow className={cn(highlightTransitionClasses, order.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={order.id} key={order.id} style={{ height: rowHeight }}>
                    <TableCell className={cn(cellClasses, "font-semibold text-stratus-blue-primary", isOverdue(order) && overdueCellEdgeClasses)}>
                      <span className="flex flex-col items-start gap-1.5">
                        {isOverdue(order) && <ServiceOrderOverdueBadge />}
                        {order.code}
                      </span>
                    </TableCell>
                    <TableCell className={cellClasses}><TruncatedText lines={2} text={order.client} /></TableCell>
                    <TableCell className={cellClasses}><OptionalText lines={2} text={order.equipment} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <ServiceOrderKindBadge className={badgeClasses} kind={order.kind} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <ServiceOrderStatus className={badgeClasses} order={order} />
                    </TableCell>
                    <TableCell className={cellClasses}><OptionalText lines={2} text={order.technician} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><ServiceOrderDeadline deadline={order.deadline} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><ServiceOrderValue value={order.value} /></TableCell>
                    <TableCell className={cellClasses}>
                      <ServiceOrderActions className="justify-center" order={order} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Ordens de serviço" className="m-0 grid list-none gap-3 p-3 @min-[600px]/orders:grid-cols-2 @min-[880px]/orders:hidden">
            {orders.map((order) => (
              <li className="min-w-0" key={order.id}>
                <article
                  className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, order.id === highlightedId && highlightedCardClasses, isOverdue(order) && overdueCardEdgeClasses)}
                  data-record-id={order.id}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-col items-start gap-1">
                      {isOverdue(order) && <ServiceOrderOverdueBadge />}
                      <h3 className="m-0 text-sm font-semibold text-stratus-blue-primary">{order.code}</h3>
                    </div>
                    <ServiceOrderStatus className="px-2 py-0.5 text-xs leading-4 font-medium" order={order} />
                  </div>
                  <p className="m-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{order.client}</p>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail icon={<Smartphone aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Equipamento"><OptionalText text={order.equipment} /></CardDetail>
                    <CardDetail icon={<UserCog aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Técnico"><OptionalText text={order.technician} /></CardDetail>
                    <CardDetail label="Tipo de OS">
                      <ServiceOrderKindBadge className="w-[96px] px-2 py-0.5 text-xs leading-4 font-medium" kind={order.kind} />
                    </CardDetail>
                    <CardDetail icon={<CalendarClock aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Prazo de entrega"><ServiceOrderDeadline deadline={order.deadline} /></CardDetail>
                    <CardDetail label="Valor"><ServiceOrderValue value={order.value} /></CardDetail>
                  </dl>
                  <ServiceOrderActions className="mt-auto justify-end border-t border-gray-secondary pt-2" order={order} />
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--orders-pagination-h) flex-none px-3"
            label="Paginação das ordens de serviço"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </>
      )}
    </div>
  )
}
