import { Eye, EyeOff, MapPin, Phone, Search, SearchX, SquarePen, Store, User } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { Supplier } from "../../types/supplier"
import { formatDistrict } from "../../utils/address"
import { displayCpfCnpj, displayPhone } from "../../utils/br-formats"
import { AddressDistrict } from "../AddressDistrict"
import { ComingSoonButton } from "../ComingSoonButton"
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

interface SuppliersTableProps {
  suppliers: Supplier[]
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
  onEdit: (supplier: Supplier) => void
  onToggleActive: (supplier: Supplier) => void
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

const densityClasses = "[--suppliers-head-h:61px] [--suppliers-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--suppliers-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--suppliers-pagination-h:60px]"

const headClasses = "h-(--suppliers-head-h) px-3 py-0 text-sm whitespace-normal @min-[1200px]/suppliers:px-5 @min-[1200px]/suppliers:text-base"
const cellClasses = "px-3 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1200px]/suppliers:px-6"
const secondaryTextClasses = "text-xs leading-4 text-dark-gray-badge"

function SupplierDocument({ cnpj }: { cnpj: string | null }) {
  return cnpj ? <span className="whitespace-nowrap tabular-nums">{displayCpfCnpj(cnpj)}</span> : <MissingValue />
}

function SupplierActions({ supplier, onEdit, onToggleActive, className }: { supplier: Supplier, onEdit: (supplier: Supplier) => void, onToggleActive: (supplier: Supplier) => void, className?: string }) {
  const ToggleIcon = supplier.active ? EyeOff : Eye
  return (
    <div className={cn("flex items-center gap-[10px]", className)}>
      <ComingSoonButton className="size-8 rounded-lg text-regal-blue-primary" label={`Visualizar ${supplier.tradeName}`}>
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </ComingSoonButton>
      <button aria-label={`Editar ${supplier.tradeName}`} className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary" onClick={() => onEdit(supplier)} type="button">
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      <button
        aria-label={`${supplier.active ? "Desativar" : "Reativar"} ${supplier.tradeName}`}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
        onClick={() => onToggleActive(supplier)}
        title={supplier.active ? "Desativar" : "Reativar"}
        type="button"
      >
        <ToggleIcon aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
    </div>
  )
}

function CardDetail({ icon, label, children, className }: { icon?: ReactNode, label: string, children: ReactNode, className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-medium text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-0.5 flex max-w-full items-start gap-[5px] text-[13px] leading-[18px] text-colors-black [overflow-wrap:anywhere] [&>svg]:mt-0.5">
        {icon}
        <div className="min-w-0">{children}</div>
      </dd>
    </div>
  )
}

export function SuppliersTable({ suppliers, pageSize, onCapacityChange, page, pageCount, onPageChange, onClearSearch, loading, error, onRetry, hasRecords, onEdit, onToggleActive, highlightedId = null }: SuppliersTableProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(VIEWPORT_FIT_QUERY).matches)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)
  const rowHeight = fitsViewport ? fittedRowHeight : DEFAULT_ROW_HEIGHT
  const tableHeight = `calc(var(--suppliers-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--suppliers-pagination-h))` }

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
      const headHeight = parseFloat(styles.getPropertyValue("--suppliers-head-h"))
      const paginationHeight = parseFloat(styles.getPropertyValue("--suppliers-pagination-h"))
      const { rows, rowHeight: fitted } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(fitted)
      onCapacityChange(rows)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsViewport, onCapacityChange])

  return (
    <div
      className={cn("@container/suppliers flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: `calc(var(--suppliers-head-h) + var(--suppliers-pagination-h) + ${MIN_ROWS * MIN_ROW_HEIGHT + 2}px)` } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando fornecedores" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : suppliers.length === 0 ? (
        hasRecords ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhum fornecedor encontrado"
          />
        ) : (
          <ListEmptyState
            description="Os fornecedores cadastrados aparecerão aqui."
            icon={Store}
            style={statusStyle}
            title="Nenhum fornecedor encontrado."
          />
        )
      ) : (
        <>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[880px]/suppliers:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Fornecedores</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[16%] @min-[1400px]/suppliers:w-[16.5%]")} scope="col">Nome fantasia</TableHead>
                  <TableHead className={cn(headClasses, "w-[160px] @min-[1200px]/suppliers:w-[180px] @min-[1400px]/suppliers:w-[13%]")} scope="col">CNPJ</TableHead>
                  <TableHead className={headClasses} scope="col">Endereço</TableHead>
                  <TableHead className={cn(headClasses, "w-[128px] @min-[1200px]/suppliers:w-[150px] @min-[1400px]/suppliers:w-[11%]")} scope="col">Contato</TableHead>
                  <TableHead className={cn(headClasses, "w-[17%] @min-[1400px]/suppliers:w-[18%]")} scope="col">Responsável</TableHead>
                  <TableHead className={cn(headClasses, "w-[96px] text-center @min-[1200px]/suppliers:w-[128px] @min-[1400px]/suppliers:w-[12%]")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[136px] text-center @min-[1200px]/suppliers:w-[142px] @min-[1400px]/suppliers:w-[12%]")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((supplier) => (
                  <TableRow className={cn(highlightTransitionClasses, supplier.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={supplier.id} key={supplier.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}>
                      <TruncatedText lines={2} text={supplier.tradeName} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <SupplierDocument cnpj={supplier.cnpj} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <div className="flex min-w-0 flex-col gap-1">
                        {supplier.address.street ? <TruncatedText className="text-soft-black" text={supplier.address.street} /> : <MissingValue />}
                        {formatDistrict(supplier.address) && (
                          <TruncatedText className={secondaryTextClasses} text={formatDistrict(supplier.address)}>
                            <AddressDistrict address={supplier.address} />
                          </TruncatedText>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-[13px] whitespace-nowrap text-soft-black tabular-nums")}>
                      {supplier.phone ? displayPhone(supplier.phone) : <MissingValue />}
                    </TableCell>
                    <TableCell className={cellClasses}>
                      {supplier.contactPerson ? (
                        <span className="flex min-w-0 items-center gap-2 text-colors-black">
                          <User aria-hidden="true" className="flex-none" size={16} strokeWidth={1.5} />
                          <TruncatedText lines={2} text={supplier.contactPerson} />
                        </span>
                      ) : <MissingValue />}
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <StatusBadge active={supplier.active} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <SupplierActions className="justify-center" supplier={supplier} onEdit={onEdit} onToggleActive={onToggleActive} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Fornecedores" className="m-0 grid list-none gap-3 p-3 @min-[600px]/suppliers:grid-cols-2 @min-[880px]/suppliers:hidden">
            {suppliers.map((supplier) => (
              <li className="min-w-0" key={supplier.id}>
                <article className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, supplier.id === highlightedId && highlightedCardClasses)} data-record-id={supplier.id}>
                  <h3 className="m-0 min-w-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{supplier.tradeName}</h3>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail label="CNPJ"><SupplierDocument cnpj={supplier.cnpj} /></CardDetail>
                    <CardDetail icon={<Phone aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Contato">
                      <span className="block tabular-nums">{supplier.phone ? displayPhone(supplier.phone) : <MissingValue />}</span>
                    </CardDetail>
                    <CardDetail className="col-span-2" icon={<MapPin aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Endereço">
                      <span className="block">{supplier.address.street ?? <MissingValue />}</span>
                      {formatDistrict(supplier.address) && <span className={cn("block", secondaryTextClasses)}><AddressDistrict address={supplier.address} /></span>}
                    </CardDetail>
                    <CardDetail icon={<User aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Responsável">
                      {supplier.contactPerson ?? <MissingValue />}
                    </CardDetail>
                    <CardDetail label="Status"><StatusBadge active={supplier.active} className="w-[104px]" /></CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-end gap-3 border-t border-gray-secondary pt-2">
                    <SupplierActions supplier={supplier} onEdit={onEdit} onToggleActive={onToggleActive} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--suppliers-pagination-h) flex-none px-3"
            label="Paginação dos fornecedores"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </>
      )}
    </div>
  )
}
