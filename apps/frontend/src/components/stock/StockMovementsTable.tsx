import { ArrowDownUp, Search, SearchX } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { useFittedRows } from "../../hooks/useFittedRows"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { StockMovement } from "../../types/stock"
import { formatTimestampDate } from "../../utils/iso-date"
import { movementKindLabels, movementKindOf, movementOrigin, signedQuantity } from "../../utils/stock"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { MissingValue } from "../MissingValue"
import { TablePagination } from "../TablePagination"
import { TruncatedText } from "../TruncatedText"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { highlightedCardClasses, highlightedRowClasses, highlightTransitionClasses } from "../ui/record-highlight"
import { MovementQuantityPill, StockItemKindBadge } from "./StockBadges"

interface StockMovementsTableProps {
  movements: StockMovement[]
  pageSize: number
  onCapacityChange: (capacity: number | null) => void
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  loading: boolean
  refreshing: boolean
  error: ApiError | null
  onRetry: () => void
  filtered: boolean
  onClearSearch: () => void
  highlightedId?: string | null
  onView: (movement: StockMovement) => void
}

const densityClasses = "[--mov-head-h:61px] [--mov-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--mov-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--mov-pagination-h:60px]"
const headClasses = "h-(--mov-head-h) px-2 py-0 text-sm whitespace-normal @min-[1300px]/movements:px-4 @min-[1300px]/movements:text-[15px]"
const cellClasses = "px-2 py-1 text-[13px] leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1300px]/movements:px-4 @min-[1300px]/movements:text-sm"
const actionButtonClasses = "inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
const originLinkClasses = "font-medium text-regal-blue-primary underline-offset-2 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

export function MovementOriginLabel({ movement }: { movement: StockMovement }) {
  const origin = movementOrigin(movement)
  return origin.href
    ? <Link className={originLinkClasses} to={origin.href}>{origin.label}</Link>
    : <TruncatedText lines={2} text={origin.label} />
}

function ViewButton({ movement, onView }: { movement: StockMovement, onView: (movement: StockMovement) => void }) {
  return (
    <button aria-label={`Visualizar movimentação de ${movement.item.name}`} className={actionButtonClasses} onClick={() => onView(movement)} title="Visualizar" type="button">
      <Search aria-hidden="true" size={20} strokeWidth={1.5} />
    </button>
  )
}

function CardDetail({ label, children, className }: { label: string, children: ReactNode, className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-medium text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-0.5 text-[13px] leading-[18px] text-colors-black [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

export function StockMovementsTable({
  movements,
  pageSize,
  onCapacityChange,
  page,
  pageCount,
  onPageChange,
  loading,
  refreshing,
  error,
  onRetry,
  filtered,
  onClearSearch,
  highlightedId = null,
  onView,
}: StockMovementsTableProps) {
  const { cardRef, fitsViewport, rowHeight, minCardHeight } = useFittedRows(onCapacityChange, "--mov-head-h", "--mov-pagination-h")
  const tableHeight = `calc(var(--mov-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--mov-pagination-h))` }

  return (
    <div
      aria-busy={loading || refreshing}
      className={cn("@container/movements flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: minCardHeight } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando movimentações" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : movements.length === 0 ? (
        filtered ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhuma movimentação encontrada"
          />
        ) : (
          <ListEmptyState
            description="Entradas, saídas e ajustes de peças e produtos aparecerão aqui."
            icon={ArrowDownUp}
            style={statusStyle}
            title="Nenhuma movimentação registrada."
          />
        )
      ) : (
        <div className={cn("flex min-h-0 flex-col transition-opacity duration-150 min-[1280px]:flex-1", refreshing && "opacity-60")}>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[1040px]/movements:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Movimentações de estoque</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[11%]")} scope="col">Código do item</TableHead>
                  <TableHead className={headClasses} scope="col">Nome do item</TableHead>
                  <TableHead className={cn(headClasses, "w-[9%] text-center")} scope="col">Tipo de item</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Movimentação</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Qtd movimentada</TableHead>
                  <TableHead className={cn(headClasses, "w-[14%] text-center")} scope="col">Origem</TableHead>
                  <TableHead className={cn(headClasses, "w-[12%] text-center")} scope="col">Responsável</TableHead>
                  <TableHead className={cn(headClasses, "w-[9%] text-center")} scope="col">Data</TableHead>
                  <TableHead className={cn(headClasses, "w-[72px] text-center")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow
                    className={cn(highlightTransitionClasses, movement.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")}
                    data-record-id={movement.id}
                    key={movement.id}
                    style={{ height: rowHeight }}
                  >
                    <TableCell className={cellClasses}>
                      {movement.item.code ? <TruncatedText className="font-semibold text-regal-blue-primary" text={movement.item.code} /> : <MissingValue />}
                    </TableCell>
                    <TableCell className={cellClasses}><TruncatedText className="text-soft-black" lines={2} text={movement.item.name} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><StockItemKindBadge kind={movement.item.kind} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>{movementKindLabels[movementKindOf(movement.type)]}</TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><MovementQuantityPill signedQuantity={signedQuantity(movement)} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><MovementOriginLabel movement={movement} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><TruncatedText lines={2} text={movement.user.name} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center tabular-nums")}>{formatTimestampDate(movement.date)}</TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><ViewButton movement={movement} onView={onView} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Movimentações" className="m-0 grid list-none gap-3 p-3 @min-[600px]/movements:grid-cols-2 @min-[1040px]/movements:hidden">
            {movements.map((movement) => (
              <li className="min-w-0" key={movement.id}>
                <article
                  className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, movement.id === highlightedId && highlightedCardClasses)}
                  data-record-id={movement.id}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="m-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{movement.item.name}</h3>
                      <p className="m-0 mt-0.5 text-xs leading-4 text-dark-gray-badge">
                        {movement.item.code ?? "Sem código"} · {movementKindLabels[movementKindOf(movement.type)]}
                      </p>
                    </div>
                    <MovementQuantityPill className="flex-none" signedQuantity={signedQuantity(movement)} />
                  </div>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail label="Tipo de item"><StockItemKindBadge className="w-auto px-3" kind={movement.item.kind} /></CardDetail>
                    <CardDetail label="Data"><span className="tabular-nums">{formatTimestampDate(movement.date)}</span></CardDetail>
                    <CardDetail label="Origem"><MovementOriginLabel movement={movement} /></CardDetail>
                    <CardDetail label="Responsável">{movement.user.name}</CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-end border-t border-gray-secondary pt-2">
                    <ViewButton movement={movement} onView={onView} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--mov-pagination-h) flex-none px-3"
            label="Paginação de movimentações"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </div>
      )}
    </div>
  )
}
