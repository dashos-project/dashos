import { Boxes, Cpu, Eye, EyeOff, Package, Search, SearchX, SquarePen, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useFittedRows } from "../../hooks/useFittedRows"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { StockItem, StockItemKind } from "../../types/stock"
import { formatCurrency } from "../../utils/format-currency"
import { capitalize, formatPercent, formatShortUnits, profitMargin, stockItemLabels, stockLevel } from "../../utils/stock"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { MissingValue } from "../MissingValue"
import { RecordCode } from "../RecordCode"
import { TablePagination } from "../TablePagination"
import { TruncatedText } from "../TruncatedText"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { highlightedCardClasses, highlightedRowClasses, highlightTransitionClasses } from "../ui/record-highlight"
import { StockLevelBadge, StockQuantityPill } from "./StockBadges"

interface StockItemsTableProps {
  kind: StockItemKind
  items: StockItem[]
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
  onView: (item: StockItem) => void
  onEdit: (item: StockItem) => void
  onToggleActive: (item: StockItem) => void
}

const densityClasses = "[--stock-head-h:61px] [--stock-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--stock-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--stock-pagination-h:60px]"

const headClasses = "h-(--stock-head-h) px-2 py-0 text-sm whitespace-normal @min-[1300px]/stock:px-4 @min-[1300px]/stock:text-[15px]"
const cellClasses = "px-2 py-1 text-[13px] leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1300px]/stock:px-4 @min-[1300px]/stock:text-sm"
const secondaryTextClasses = "text-xs leading-4 text-dark-gray-badge"
const actionButtonClasses = "inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

const kindIcons: Record<StockItemKind, LucideIcon> = { part: Cpu, product: Package }

const emptyMessages: Record<StockItemKind, { notFound: string, none: string, description: string }> = {
  part: { notFound: "Nenhuma peça encontrada", none: "Nenhuma peça cadastrada.", description: "As peças cadastradas aparecerão aqui." },
  product: { notFound: "Nenhum produto encontrado", none: "Nenhum produto cadastrado.", description: "Os produtos cadastrados aparecerão aqui." },
}

function Money({ value }: { value: number | null }) {
  return value === null ? <MissingValue /> : <span className="whitespace-nowrap tabular-nums">{formatCurrency(value)}</span>
}

function SalePrice({ item }: { item: StockItem }) {
  const margin = profitMargin(item.costPrice, item.salePrice)
  return (
    <span className="flex flex-col items-center gap-0.5">
      <Money value={item.salePrice} />
      {margin !== null && <span className={cn(secondaryTextClasses, margin < 0 && "text-danger-primary")}>Margem {formatPercent(margin)}</span>}
    </span>
  )
}

function ItemCode({ item }: { item: StockItem }) {
  return <RecordCode code={item.code} />
}

function ItemActions({ item, onView, onEdit, onToggleActive, className }: Pick<StockItemsTableProps, "onView" | "onEdit" | "onToggleActive"> & { item: StockItem, className?: string }) {
  const ToggleIcon = item.active ? EyeOff : Eye
  const toggleLabel = item.active ? "Desativar" : "Reativar"
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <button aria-label={`Visualizar ${item.name}`} className={actionButtonClasses} onClick={() => onView(item)} title="Visualizar" type="button">
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      <button aria-label={`Editar ${item.name}`} className={actionButtonClasses} onClick={() => onEdit(item)} title="Editar" type="button">
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      <button aria-label={`${toggleLabel} ${item.name}`} className={actionButtonClasses} onClick={() => onToggleActive(item)} title={toggleLabel} type="button">
        <ToggleIcon aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
    </div>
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

function itemSubtitle(item: StockItem) {
  if (item.kind === "product") return item.category
  return [item.brand, item.model].filter(Boolean).join(" · ") || null
}

export function StockItemsTable({
  kind,
  items,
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
  onEdit,
  onToggleActive,
}: StockItemsTableProps) {
  const { cardRef, fitsViewport, rowHeight, minCardHeight } = useFittedRows(onCapacityChange, "--stock-head-h", "--stock-pagination-h")
  const tableHeight = `calc(var(--stock-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--stock-pagination-h))` }
  const labels = stockItemLabels[kind]
  const isPart = kind === "part"
  const actions = { onView, onEdit, onToggleActive }

  return (
    <div
      aria-busy={loading || refreshing}
      className={cn("@container/stock flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: minCardHeight } : undefined}
    >
      {loading ? (
        <ListLoadingState label={`Carregando ${labels.plural}`} rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : items.length === 0 ? (
        filtered ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title={emptyMessages[kind].notFound}
          />
        ) : (
          <ListEmptyState
            description={emptyMessages[kind].description}
            icon={Boxes}
            style={statusStyle}
            title={emptyMessages[kind].none}
          />
        )
      ) : (
        <div className={cn("flex min-h-0 flex-col transition-opacity duration-150 min-[1280px]:flex-1", refreshing && "opacity-60")}>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[1040px]/stock:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">{capitalize(labels.plural)} em estoque</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[128px] @min-[1300px]/stock:w-[11%]")} scope="col">Código</TableHead>
                  <TableHead className={headClasses} scope="col">Nome</TableHead>
                  {!isPart && <TableHead className={cn(headClasses, "w-[11%]")} scope="col">Categoria</TableHead>}
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Qtd disponível</TableHead>
                  <TableHead className={cn(headClasses, "w-[9%] text-center")} scope="col">Estoque mínimo</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Custo unitário</TableHead>
                  {isPart && <TableHead className={cn(headClasses, "w-[12%] text-center")} scope="col">Fornecedor</TableHead>}
                  <TableHead className={cn(headClasses, "w-[11%] text-center")} scope="col">Preço de venda</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Situação</TableHead>
                  <TableHead className={cn(headClasses, "w-[124px] text-center")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const level = stockLevel(item.currentStock, item.minimumStock)
                  const subtitle = itemSubtitle(item)
                  return (
                    <TableRow className={cn(highlightTransitionClasses, item.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={item.id} key={item.id} style={{ height: rowHeight }}>
                      <TableCell className={cellClasses}><ItemCode item={item} /></TableCell>
                      <TableCell className={cellClasses}>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <TruncatedText className="text-soft-black" lines={subtitle && isPart ? 1 : 2} text={item.name} />
                          {isPart && subtitle && <TruncatedText className={secondaryTextClasses} text={subtitle} />}
                        </div>
                      </TableCell>
                      {!isPart && <TableCell className={cellClasses}>{item.category ? <TruncatedText lines={2} text={item.category} /> : <MissingValue />}</TableCell>}
                      <TableCell className={cn(cellClasses, "text-center")}><StockQuantityPill level={level} quantity={item.currentStock} /></TableCell>
                      <TableCell className={cn(cellClasses, "text-center tabular-nums")}>{formatShortUnits(item.minimumStock)}</TableCell>
                      <TableCell className={cn(cellClasses, "text-center")}><Money value={item.costPrice} /></TableCell>
                      {isPart && <TableCell className={cn(cellClasses, "text-center")}>{item.supplier ? <TruncatedText lines={2} text={item.supplier.name} /> : <MissingValue />}</TableCell>}
                      <TableCell className={cn(cellClasses, "text-center")}><SalePrice item={item} /></TableCell>
                      <TableCell className={cn(cellClasses, "text-center")}><StockLevelBadge active={item.active} level={level} /></TableCell>
                      <TableCell className={cellClasses}><ItemActions {...actions} className="justify-center" item={item} /></TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <ul aria-label={capitalize(labels.plural)} className="m-0 grid list-none gap-3 p-3 @min-[600px]/stock:grid-cols-2 @min-[1040px]/stock:hidden">
            {items.map((item) => {
              const level = stockLevel(item.currentStock, item.minimumStock)
              const subtitle = itemSubtitle(item)
              const margin = profitMargin(item.costPrice, item.salePrice)
              const KindIcon = kindIcons[kind]
              return (
                <li className="min-w-0" key={item.id}>
                  <article className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, item.id === highlightedId && highlightedCardClasses)} data-record-id={item.id}>
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-lg bg-botticcelli-blue text-regal-blue-primary">
                          <KindIcon size={18} strokeWidth={1.6} />
                        </span>
                        <div className="min-w-0">
                          <h3 className="m-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{item.name}</h3>
                          <p className={cn("m-0 mt-0.5", secondaryTextClasses)}>
                            {item.code ?? "Sem código"}
                            {subtitle && <> · {subtitle}</>}
                          </p>
                        </div>
                      </div>
                      <StockLevelBadge active={item.active} className="w-auto flex-none px-3" level={level} />
                    </div>
                    <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                      <CardDetail label="Qtd disponível"><StockQuantityPill level={level} quantity={item.currentStock} /></CardDetail>
                      <CardDetail label="Estoque mínimo"><span className="tabular-nums">{formatShortUnits(item.minimumStock)}</span></CardDetail>
                      <CardDetail label="Custo unitário"><Money value={item.costPrice} /></CardDetail>
                      <CardDetail label="Preço de venda">
                        <Money value={item.salePrice} />
                        {margin !== null && <span className={cn("block", secondaryTextClasses)}>Margem {formatPercent(margin)}</span>}
                      </CardDetail>
                      {isPart && <CardDetail className="col-span-2" label="Fornecedor">{item.supplier?.name ?? <MissingValue />}</CardDetail>}
                    </dl>
                    <div className="mt-auto flex items-center justify-end gap-3 border-t border-gray-secondary pt-2">
                      <ItemActions {...actions} item={item} />
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>

          <TablePagination
            className="h-(--stock-pagination-h) flex-none px-3"
            label={`Paginação de ${labels.plural}`}
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </div>
      )}
    </div>
  )
}
