import { CalendarCheck, CalendarClock, Search, Smartphone } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Link } from "react-router"
import { useFittedRows } from "../../hooks/useFittedRows"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { ServiceOrder } from "../../types/service-order"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { MissingValue } from "../MissingValue"
import { TablePagination } from "../TablePagination"
import { TruncatedText } from "../TruncatedText"
import { ServiceOrderKindBadge, ServiceOrderStageBadge } from "../service-orders/ServiceOrderBadges"
import { serviceOrderStatusLabel } from "../service-orders/service-order-stages"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { deadlineLabel } from "./dashboard-orders"

interface DeliveryTableProps {
  deliveries: ServiceOrder[]
  loading: boolean
  error: ApiError | null
  onRetry: () => void
}

const DEFAULT_PAGE_SIZE = 8
// Ajuste de linhas à altura disponível, exceto no modo quase quadrado de 1024–1599px, em que a Visão geral empilha os
// painéis e o card tem a altura do próprio conteúdo.
const FIT_QUERY = "(min-width: 1600px), (min-width: 1280px) and (min-aspect-ratio: 3001/2000)"

const densityClasses = "[--deliveries-head-h:52px] [--deliveries-pagination-h:60px]"
const headClasses = "h-(--deliveries-head-h) px-2 py-0 text-[13px] whitespace-normal @min-[720px]/deliveries:px-3 @min-[720px]/deliveries:text-sm @min-[900px]/deliveries:px-4"
const cellClasses = "px-2 py-1 text-[13px] leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[720px]/deliveries:px-3 @min-[720px]/deliveries:text-sm @min-[900px]/deliveries:px-4"
const kindBadgeClasses = "min-h-6 px-2 py-1 text-xs font-semibold leading-4 min-[768px]:max-[1839px]:min-h-[22px] min-[768px]:max-[1839px]:px-1.5 min-[768px]:max-[1839px]:py-0.5 min-[768px]:max-[1839px]:text-[11px] min-[768px]:max-[1839px]:leading-[14px]"
const statusBadgeClasses = "min-h-[22px] px-[6px] py-[3px] text-xs font-semibold leading-4 min-[768px]:max-[1839px]:min-h-5 min-[768px]:max-[1839px]:px-1.5 min-[768px]:max-[1839px]:py-0.5 min-[768px]:max-[1839px]:text-[11px] min-[768px]:max-[1839px]:leading-[14px]"

function DeliveryDeadline({ deadline }: { deadline: string | null }) {
  if (deadline === null) return <MissingValue />
  return <time className="whitespace-nowrap tabular-nums" dateTime={deadline}>{deadlineLabel(deadline)}</time>
}

function OptionalText({ text, lines }: { text: string | null, lines?: 1 | 2 }) {
  if (text === null) return <MissingValue />
  return lines ? <TruncatedText lines={lines} text={text} /> : <>{text}</>
}

function ViewLink({ order }: { order: ServiceOrder }) {
  return (
    <Link
      aria-label={`Visualizar ${order.code}`}
      className="inline-flex size-8 flex-none items-center justify-center rounded-lg text-regal-blue-primary transition-colors hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
      title="Visualizar"
      to={`/ordens-de-servico/${order.id}`}
    >
      <Search aria-hidden="true" size={20} strokeWidth={1.5} />
    </Link>
  )
}

function CardDetail({ icon, label, children }: { icon?: ReactNode, label: string, children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-0.5 inline-flex max-w-full items-start gap-[5px] text-[13px] leading-[18px] text-colors-black [overflow-wrap:break-word] [&>svg]:mt-0.5">
        {icon}
        <span className="min-w-0">{children}</span>
      </dd>
    </div>
  )
}

export function DeliveryTable({ deliveries, loading, error, onRetry }: DeliveryTableProps) {
  const [capacity, setCapacity] = useState<number | null>(null)
  const [page, setPage] = useState(1)
  const { cardRef, fitsViewport, rowHeight, minCardHeight } = useFittedRows(setCapacity, "--deliveries-head-h", "--deliveries-pagination-h", FIT_QUERY)

  const pageSize = capacity ?? DEFAULT_PAGE_SIZE
  const pageCount = Math.max(1, Math.ceil(deliveries.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = deliveries.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  // Fora do ajuste à viewport a tabela reserva a altura de uma página completa, para não variar entre páginas.
  const bodyRows = Math.max(1, Math.min(pageSize, deliveries.length))
  const tableHeight = `calc(var(--deliveries-head-h) + ${bodyRows * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { minHeight: `calc(var(--deliveries-head-h) + ${pageSize * rowHeight}px)` }

  return (
    <div
      aria-busy={loading}
      className={cn("@container/deliveries flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white", fitsViewport && "flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: minCardHeight } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando próximas entregas…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : deliveries.length === 0 ? (
        <ListEmptyState
          description="As ordens de serviço em andamento com prazo de entrega aparecerão aqui."
          icon={CalendarCheck}
          style={statusStyle}
          title="Nenhuma entrega próxima"
        />
      ) : (
        <div className={cn("flex flex-col", fitsViewport && "min-h-0 flex-1")}>
          <div
            className={cn("hidden overflow-y-auto overscroll-contain @min-[520px]/deliveries:block [&>[data-slot=table-container]]:overflow-visible", fitsViewport && "min-h-0 flex-1")}
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Ordens de serviço com entrega próxima</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[16%] @min-[720px]/deliveries:w-[13%]")} scope="col">#OS</TableHead>
                  <TableHead className={headClasses} scope="col">
                    Cliente
                    <span className="@min-[720px]/deliveries:hidden"> / Equipamento</span>
                  </TableHead>
                  <TableHead className={cn(headClasses, "hidden w-[18%] @min-[720px]/deliveries:table-cell")} scope="col">Equipamento</TableHead>
                  <TableHead className={cn(headClasses, "w-[16%] text-center @min-[720px]/deliveries:w-[14%]")} scope="col">Tipo de OS</TableHead>
                  <TableHead className={cn(headClasses, "w-[18%] text-center @min-[720px]/deliveries:w-[16%]")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[92px] text-center @min-[720px]/deliveries:w-[13%]")} scope="col">Prazo</TableHead>
                  <TableHead className={cn(headClasses, "w-[52px] text-center @min-[720px]/deliveries:w-[72px]")} scope="col">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((order) => (
                  <TableRow className="odd:bg-grey-1" key={order.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}>
                      <TruncatedText className="font-semibold text-stratus-blue-primary" text={order.code} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <TruncatedText className="text-soft-black @max-[719px]/deliveries:line-clamp-1" lines={2} text={order.client} />
                      {/* em larguras menores o equipamento acompanha o cliente, em vez de ocupar uma coluna própria */}
                      <span className="mt-0.5 block text-xs leading-4 text-dark-gray-badge @min-[720px]/deliveries:hidden">
                        <OptionalText lines={1} text={order.equipment} />
                      </span>
                    </TableCell>
                    <TableCell className={cn(cellClasses, "hidden @min-[720px]/deliveries:table-cell")}><OptionalText lines={2} text={order.equipment} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <ServiceOrderKindBadge className={cn(kindBadgeClasses, "w-full max-w-[96px] min-[768px]:max-[1839px]:max-w-[88px]")} kind={order.kind} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <ServiceOrderStageBadge className={cn(statusBadgeClasses, "w-full max-w-[96px]")} label={serviceOrderStatusLabel(order)} stage={order.stage} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><DeliveryDeadline deadline={order.deadline} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><ViewLink order={order} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Entregas próximas" className={cn("m-0 grid list-none gap-3 p-3 @min-[520px]/deliveries:hidden", fitsViewport && "min-h-0 flex-1 overflow-y-auto")}>
            {visible.map((order) => (
              <li className="min-w-0" key={order.id}>
                <article className="flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 min-w-0 text-sm font-semibold text-stratus-blue-primary [overflow-wrap:anywhere]">{order.code}</h3>
                    <ServiceOrderStageBadge className={statusBadgeClasses} label={serviceOrderStatusLabel(order)} stage={order.stage} />
                  </div>
                  <p className="m-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{order.client}</p>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail icon={<Smartphone aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Equipamento"><OptionalText text={order.equipment} /></CardDetail>
                    <CardDetail icon={<CalendarClock aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Prazo de entrega"><DeliveryDeadline deadline={order.deadline} /></CardDetail>
                    <CardDetail label="Tipo de OS">
                      <ServiceOrderKindBadge className={cn(kindBadgeClasses, "w-[96px]")} kind={order.kind} />
                    </CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-end border-t border-gray-secondary pt-2">
                    <ViewLink order={order} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--deliveries-pagination-h) flex-none px-3"
            label="Paginação das próximas entregas"
            onPageChange={setPage}
            page={currentPage}
            pageCount={pageCount}
          />
        </div>
      )}
    </div>
  )
}
