import { Search, SearchX, ShoppingBag } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { useFittedRows } from "../../hooks/useFittedRows"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { SaleListItem } from "../../types/sale"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { CountBadge } from "../CountBadge"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { RecordCode } from "../RecordCode"
import { TablePagination } from "../TablePagination"
import { TruncatedText } from "../TruncatedText"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { SaleStatusBadge, SaleTypeBadge } from "./SaleBadges"

interface SalesTableProps {
  sales: SaleListItem[]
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
}

const densityClasses = "[--sales-head-h:61px] [--sales-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--sales-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--sales-pagination-h:60px]"
const headClasses = "h-(--sales-head-h) px-3 py-0 text-sm whitespace-normal @min-[1200px]/sales:px-5 @min-[1200px]/sales:text-[15px]"
const cellClasses = "px-3 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1200px]/sales:px-5"
const tableBadgeClasses = "w-full max-w-[112px] px-1.5"

function clientName(sale: SaleListItem) {
  return sale.client?.name ?? "Consumidor final"
}

function SaleDate({ date }: { date: string }) {
  return <time className="whitespace-nowrap tabular-nums" dateTime={date}>{formatTimestampDate(date)}</time>
}

function ViewLink({ sale }: { sale: SaleListItem }) {
  return (
    <Link
      aria-label={`Visualizar ${sale.code}`}
      className="inline-flex size-8 flex-none items-center justify-center rounded-lg text-regal-blue-primary transition-colors hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
      title="Visualizar"
      to={`/vendas/${sale.id}`}
    >
      <Search aria-hidden="true" size={20} strokeWidth={1.5} />
    </Link>
  )
}

function CardDetail({ label, children }: { label: string, children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-0.5 text-[13px] leading-[18px] text-colors-black [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

export function SalesTable({
  sales,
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
}: SalesTableProps) {
  const { cardRef, fitsViewport, rowHeight, minCardHeight } = useFittedRows(onCapacityChange, "--sales-head-h", "--sales-pagination-h")
  const tableHeight = `calc(var(--sales-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--sales-pagination-h))` }

  return (
    <div
      aria-busy={loading || refreshing}
      className={cn("@container/sales flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: minCardHeight } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando vendas…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : sales.length === 0 ? (
        filtered ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhuma venda encontrada"
          />
        ) : (
          <ListEmptyState
            description="As vendas registradas aparecerão aqui."
            icon={ShoppingBag}
            style={statusStyle}
            title="Nenhuma venda registrada"
          />
        )
      ) : (
        <div className={cn("flex min-h-0 flex-col transition-opacity duration-150 min-[1280px]:flex-1", refreshing && "opacity-60")}>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[960px]/sales:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Vendas</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[136px] @min-[1200px]/sales:w-[150px] @min-[1400px]/sales:w-[11%]")} scope="col">Código</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Data</TableHead>
                  <TableHead className={headClasses} scope="col">Cliente</TableHead>
                  <TableHead className={cn(headClasses, "w-[13%] @min-[1400px]/sales:w-[14%]")} scope="col">Vendedor</TableHead>
                  <TableHead className={cn(headClasses, "w-[12%] text-center")} scope="col">Tipo</TableHead>
                  <TableHead className={cn(headClasses, "w-[80px] text-center @min-[1200px]/sales:w-[7%]")} scope="col">Itens</TableHead>
                  <TableHead className={cn(headClasses, "w-[12%] text-center")} scope="col">Total</TableHead>
                  <TableHead className={cn(headClasses, "w-[12%] text-center")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[72px] text-center")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map((sale) => (
                  <TableRow className="odd:bg-grey-1" key={sale.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}><RecordCode code={sale.code} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><SaleDate date={sale.date} /></TableCell>
                    <TableCell className={cellClasses}>
                      <TruncatedText className={sale.client ? "text-soft-black" : "text-dark-gray-badge italic"} lines={2} text={clientName(sale)} />
                    </TableCell>
                    <TableCell className={cellClasses}><TruncatedText lines={2} text={sale.seller.fullName} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><SaleTypeBadge className={tableBadgeClasses} type={sale.type} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><CountBadge count={sale.productCount} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center font-semibold whitespace-nowrap text-soft-black tabular-nums")}>{formatCurrency(sale.total)}</TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><SaleStatusBadge className={tableBadgeClasses} status={sale.status} /></TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}><ViewLink sale={sale} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Vendas" className="m-0 grid list-none gap-3 p-3 @min-[600px]/sales:grid-cols-2 @min-[960px]/sales:hidden">
            {sales.map((sale) => (
              <li className="min-w-0" key={sale.id}>
                <article className="flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <h3 className="m-0 text-sm font-semibold text-stratus-blue-primary">{sale.code}</h3>
                      <span className="text-xs text-dark-gray-badge"><SaleDate date={sale.date} /></span>
                    </div>
                    <SaleStatusBadge className="px-2.5 py-0.5 text-xs" status={sale.status} />
                  </div>
                  <div className="flex min-w-0 items-baseline justify-between gap-3">
                    <p className={cn("m-0 min-w-0 text-base font-semibold [overflow-wrap:anywhere]", sale.client ? "text-soft-black" : "text-dark-gray-badge italic")}>{clientName(sale)}</p>
                    <p className="m-0 flex-none text-base font-bold whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(sale.total)}</p>
                  </div>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail label="Vendedor">{sale.seller.fullName}</CardDetail>
                    <CardDetail label="Itens"><CountBadge count={sale.productCount} /></CardDetail>
                    <CardDetail label="Tipo"><SaleTypeBadge className="px-2.5 py-0.5 text-xs" type={sale.type} /></CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-end border-t border-gray-secondary pt-2">
                    <ViewLink sale={sale} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--sales-pagination-h) flex-none px-3"
            label="Paginação das vendas"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </div>
      )}
    </div>
  )
}
