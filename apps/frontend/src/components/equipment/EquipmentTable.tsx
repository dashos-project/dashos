import { Eye, EyeOff, Search, SearchX, SquarePen, User } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import type { EquipmentRow } from "../../hooks/useEquipmentList"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { EquipmentType } from "../../types/equipment"
import { ComingSoonButton } from "../ComingSoonButton"
import { CopyButton } from "../CopyButton"
import { RecordCode } from "../RecordCode"
import { ListErrorState, ListLoadingState } from "../ListStatus"
import { StatusBadge } from "../StatusBadge"
import { TablePagination } from "../TablePagination"
import { TruncatedText } from "../TruncatedText"
import { Button } from "../ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
import { highlightedCardClasses, highlightedRowClasses, highlightTransitionClasses } from "../ui/record-highlight"

interface EquipmentTableProps {
  items: EquipmentRow[]
  pageSize: number
  onCapacityChange: (capacity: number | null) => void
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  onClearSearch: () => void
  onEdit: (item: EquipmentRow) => void
  onToggleActive?: (item: EquipmentRow) => void
  loading?: boolean
  error?: ApiError | null
  onRetry?: () => void
  hasRecords?: boolean
  highlightedId?: string | null
}

const VIEWPORT_FIT_QUERY = "(min-width: 1280px)"
const TABLE_MIN_WIDTH = 1024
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

const densityClasses = "[--equipment-head-h:61px] [--equipment-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--equipment-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--equipment-pagination-h:60px]"
// A partir de 1200px todas as colunas usam percentuais que somam 100%, para a sobra de largura se distribuir
// entre elas em vez de ir inteira para a coluna sem largura definida.
const headClasses = "h-(--equipment-head-h) px-2 py-0 text-sm whitespace-normal @min-[1100px]/equipment:px-3 @min-[1200px]/equipment:text-base @min-[1500px]/equipment:px-5"
const cellClasses = "px-2 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1100px]/equipment:px-3 @min-[1500px]/equipment:px-6"

// Três botões de 32px exigem padding menor que o das demais colunas para caber sem transbordar
const actionsColumnClasses = "px-1.5 @min-[1100px]/equipment:px-1.5 @min-[1500px]/equipment:px-3"

// O padding padrão da célula deixaria menos espaço que a badge precisa para "Smartwatch" com respiro lateral
const typeColumnClasses = "px-1.5 @min-[1100px]/equipment:px-2 @min-[1500px]/equipment:px-3"

const SERIAL_LABEL = "N° de série / IMEI"

function EquipmentTypeBadge({ type, className }: { type: EquipmentType, className?: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center justify-center rounded-full border-[0.8px] border-neutral-blue text-center whitespace-nowrap text-soft-black", className)}>
      {type}
    </span>
  )
}

function EquipmentCode({ code }: { code: string }) {
  return <RecordCode className="@min-[1100px]/equipment:gap-1.5" code={code} fallback={<span className="text-dark-gray-badge italic">Não informado</span>} />
}

function SerialOrImei({ value }: { value?: string | null }) {
  if (!value) return <span className="text-dark-gray-badge italic">Não informado</span>
  return <span className="whitespace-nowrap tabular-nums">{value}</span>
}

const actionButtonClasses = "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

function EquipmentActions({ item, onEdit, onToggleActive, className }: { item: EquipmentRow, onEdit: (item: EquipmentRow) => void, onToggleActive?: (item: EquipmentRow) => void, className?: string }) {
  const ToggleIcon = item.active ? EyeOff : Eye
  return (
    <div className={cn("flex items-center gap-[10px]", className)}>
      <ComingSoonButton className="size-8 rounded-lg text-regal-blue-primary" label={`Visualizar ${item.name}`}>
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </ComingSoonButton>
      <button aria-label={`Editar ${item.name}`} className={actionButtonClasses} onClick={() => onEdit(item)} type="button">
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      {onToggleActive && (
        <button
          aria-label={`${item.active ? "Desativar" : "Reativar"} ${item.name}`}
          className={actionButtonClasses}
          onClick={() => onToggleActive(item)}
          title={item.active ? "Desativar" : "Reativar"}
          type="button"
        >
          <ToggleIcon aria-hidden="true" size={20} strokeWidth={1.5} />
        </button>
      )}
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

export function EquipmentTable({
  items,
  pageSize,
  onCapacityChange,
  page,
  pageCount,
  onPageChange,
  onClearSearch,
  onEdit,
  onToggleActive,
  loading = false,
  error = null,
  onRetry = () => {},
  hasRecords = true,
  highlightedId = null,
}: EquipmentTableProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(VIEWPORT_FIT_QUERY).matches)
  const [showsTable, setShowsTable] = useState(true)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)
  const fitsHeight = fitsViewport && showsTable
  const rowHeight = fitsHeight ? fittedRowHeight : DEFAULT_ROW_HEIGHT
  const tableHeight = `calc(var(--equipment-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsHeight ? undefined : { height: `calc(${tableHeight} + var(--equipment-pagination-h))` }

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
    if (!card) return

    const observer = new ResizeObserver(() => {
      const fits = card.clientWidth >= TABLE_MIN_WIDTH
      setShowsTable(fits)
      if (!fits) onCapacityChange(null)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [onCapacityChange])

  useEffect(() => {
    const card = cardRef.current
    if (!fitsHeight || !card) return

    const observer = new ResizeObserver(() => {
      const styles = getComputedStyle(card)
      const headHeight = parseFloat(styles.getPropertyValue("--equipment-head-h"))
      const paginationHeight = parseFloat(styles.getPropertyValue("--equipment-pagination-h"))
      const { rows, rowHeight: fitted } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(fitted)
      onCapacityChange(rows)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsHeight, onCapacityChange])

  return (
    <div
      className={cn("@container/equipment flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white", fitsHeight ? "flex-1" : "flex-none", densityClasses)}
      data-fit-height={fitsHeight || undefined}
      ref={cardRef}
      style={fitsHeight ? { minHeight: `calc(var(--equipment-head-h) + var(--equipment-pagination-h) + ${MIN_ROWS * MIN_ROW_HEIGHT + 2}px)` } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando equipamentos…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : items.length === 0 ? (
        <div
          className="grid min-h-[280px] place-content-center justify-items-center gap-3 p-6 text-center min-[1280px]:min-h-0 min-[1280px]:flex-1"
          role="status"
          style={statusStyle}
        >
          <span className="grid size-12 place-items-center rounded-xl bg-light-gray-primary text-regal-blue-primary">
            <SearchX aria-hidden="true" size={24} />
          </span>
          <p className="m-0 text-base font-semibold text-soft-black">
            {hasRecords ? "Nenhum equipamento encontrado" : "Nenhum equipamento cadastrado"}
          </p>
          <p className="m-0 text-sm text-dark-gray-badge">
            {hasRecords ? "Revise a busca ou os filtros aplicados." : "Comece criando o primeiro equipamento da sua assistência."}
          </p>
          {hasRecords && (
            <Button className="mt-1 h-9 cursor-pointer rounded-lg bg-light-gray-primary px-4 font-semibold text-regal-blue-primary hover:bg-light-gray-badge" onClick={onClearSearch} variant="ghost">
              Limpar busca e filtros
            </Button>
          )}
        </div>
      ) : (
        <>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[1024px]/equipment:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsHeight ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Equipamentos</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[176px] @min-[1100px]/equipment:w-[184px] @min-[1200px]/equipment:w-[15.5%] @min-[1500px]/equipment:w-[14.5%]")} scope="col">Código</TableHead>
                  <TableHead className={cn(headClasses, "w-[10%] @min-[1200px]/equipment:w-[11%] @min-[1500px]/equipment:w-[12%]")} scope="col">Nome</TableHead>
                  <TableHead className={cn(headClasses, "w-[100px] text-center @min-[1100px]/equipment:w-[108px] @min-[1200px]/equipment:w-[9%] @min-[1500px]/equipment:w-[8.5%]")} scope="col">Tipo</TableHead>
                  <TableHead className={cn(headClasses, "w-[142px] @min-[1100px]/equipment:w-[150px] @min-[1200px]/equipment:w-[12.5%]")} scope="col">{SERIAL_LABEL}</TableHead>
                  <TableHead className={cn(headClasses, "@min-[1200px]/equipment:w-[12.5%] @min-[1500px]/equipment:w-[13%]")} scope="col">Cliente</TableHead>
                  <TableHead className={cn(headClasses, "w-[96px] text-center @min-[1100px]/equipment:w-[100px] @min-[1200px]/equipment:w-[8.5%] @min-[1500px]/equipment:w-[9%]")} scope="col">Marca</TableHead>
                  <TableHead className={cn(headClasses, "w-[11%] text-center @min-[1200px]/equipment:w-[12%] @min-[1500px]/equipment:w-[13.5%]")} scope="col">Modelo</TableHead>
                  <TableHead className={cn(headClasses, "w-[92px] text-center @min-[1100px]/equipment:w-[100px] @min-[1200px]/equipment:w-[8.5%] @min-[1500px]/equipment:w-[7.5%]")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, actionsColumnClasses, "w-[124px] text-center @min-[1200px]/equipment:w-[10.5%] @min-[1500px]/equipment:w-[9.5%]")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow className={cn(highlightTransitionClasses, item.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={item.id} key={item.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}>
                      <EquipmentCode code={item.code} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <TruncatedText className="text-colors-black" lines={2} text={item.name} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, typeColumnClasses, "text-center")}>
                      <EquipmentTypeBadge className="w-full max-w-[104px] px-2.5 py-1 text-[13px] leading-4 font-medium" type={item.type} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <SerialOrImei value={item.serialOrImei} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <span className="flex min-w-0 items-center gap-2 text-colors-black">
                        <User aria-hidden="true" className="flex-none" size={16} strokeWidth={1.5} />
                        <TruncatedText lines={2} text={item.clientName ?? "—"} />
                      </span>
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center text-colors-black")}>{item.brand || "—"}</TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <div className="flex min-w-0 flex-col gap-1">
                        <TruncatedText className="text-soft-black" text={item.model || "—"} />
                        {item.color && <TruncatedText className="text-[13px] leading-4 text-dark-gray-badge" text={item.color} />}
                      </div>
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <StatusBadge active={item.active} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, actionsColumnClasses)}>
                      <EquipmentActions className="justify-center gap-2" item={item} onEdit={onEdit} onToggleActive={onToggleActive} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Equipamentos" className="m-0 grid list-none content-start gap-3 p-3 @min-[600px]/equipment:grid-cols-2 @min-[900px]/equipment:grid-cols-3 @min-[1024px]/equipment:hidden">
            {items.map((item) => (
              <li className="min-w-0" key={item.id}>
                <article className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, item.id === highlightedId && highlightedCardClasses)} data-record-id={item.id}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="m-0 min-w-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{item.name}</h3>
                    <EquipmentTypeBadge className="mt-0.5 flex-none px-2 py-0.5 text-xs leading-4 font-medium" type={item.type} />
                  </div>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail className="col-span-2" label="Código">
                      <span className="-my-1.5 flex items-center gap-1.5 text-sm">
                        <span className="font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums">{item.code || "—"}</span>
                        {item.code && <CopyButton label="Copiar código" value={item.code} />}
                      </span>
                    </CardDetail>
                    <CardDetail label={SERIAL_LABEL}><SerialOrImei value={item.serialOrImei} /></CardDetail>
                    <CardDetail label="Marca">{item.brand || "—"}</CardDetail>
                    <CardDetail label="Modelo">
                      <span className="block">{item.model || "—"}</span>
                      {item.color && <span className="block text-xs leading-4 text-dark-gray-badge">{item.color}</span>}
                    </CardDetail>
                    <CardDetail label="Status"><StatusBadge active={item.active} className="w-[104px]" /></CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-secondary pt-2">
                    <p className="m-0 flex min-w-0 items-start gap-2 text-[13px] leading-[18px] text-soft-black">
                      <User aria-hidden="true" className="mt-px flex-none text-dark-gray-badge" size={16} strokeWidth={1.5} />
                      <span className="sr-only">Cliente: </span>
                      <span className="[overflow-wrap:anywhere]">{item.clientName ?? "—"}</span>
                    </p>
                    <EquipmentActions className="flex-none" item={item} onEdit={onEdit} onToggleActive={onToggleActive} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--equipment-pagination-h) flex-none px-3"
            label="Paginação dos equipamentos"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </>
      )}
    </div>
  )
}
