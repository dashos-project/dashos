import { Eye, EyeOff, MapPin, Phone, Search, SearchX, SquarePen, Users } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { AddressDistrict } from "../AddressDistrict"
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
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { Client } from "../../types/client"
import { formatDistrict } from "../../utils/address"
import { displayCpfCnpj, displayPhone } from "../../utils/br-formats"
import { ClientPersonTypeBadge } from "./ClientBadges"

interface ClientsTableProps {
  clients: Client[]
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
  onEdit: (client: Client) => void
  onToggleActive: (client: Client) => void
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

const densityClasses = "[--clients-head-h:61px] [--clients-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--clients-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--clients-pagination-h:60px]"

const headClasses = "h-(--clients-head-h) px-3 py-0 text-sm whitespace-normal @min-[1200px]/clients:px-5 @min-[1200px]/clients:text-base"
const cellClasses = "px-3 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1200px]/clients:px-6"
const secondaryTextClasses = "text-xs leading-4 text-dark-gray-badge"

function ClientDocument({ document }: { document: string | null }) {
  return document ? <span className="whitespace-nowrap tabular-nums">{displayCpfCnpj(document)}</span> : <MissingValue />
}

const actionButtonClasses = "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

function ClientActions({ client, onEdit, onToggleActive, className }: { client: Client, onEdit: (client: Client) => void, onToggleActive: (client: Client) => void, className?: string }) {
  const ToggleIcon = client.active ? EyeOff : Eye
  return (
    <div className={cn("flex items-center gap-[10px]", className)}>
      <ComingSoonButton className="size-8 rounded-lg text-regal-blue-primary" label={`Visualizar ${client.name}`}>
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </ComingSoonButton>
      <button aria-label={`Editar ${client.name}`} className={actionButtonClasses} onClick={() => onEdit(client)} type="button">
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      <button
        aria-label={`${client.active ? "Desativar" : "Reativar"} ${client.name}`}
        className={actionButtonClasses}
        onClick={() => onToggleActive(client)}
        title={client.active ? "Desativar" : "Reativar"}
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

export function ClientsTable({ clients, pageSize, onCapacityChange, page, pageCount, onPageChange, onClearSearch, loading, error, onRetry, hasRecords, onEdit, onToggleActive, highlightedId = null }: ClientsTableProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(VIEWPORT_FIT_QUERY).matches)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)
  const rowHeight = fitsViewport ? fittedRowHeight : DEFAULT_ROW_HEIGHT
  const tableHeight = `calc(var(--clients-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--clients-pagination-h))` }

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
      const headHeight = parseFloat(styles.getPropertyValue("--clients-head-h"))
      const paginationHeight = parseFloat(styles.getPropertyValue("--clients-pagination-h"))
      const { rows, rowHeight: fitted } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(fitted)
      onCapacityChange(rows)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsViewport, onCapacityChange])

  return (
    <div
      className={cn("@container/clients flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: `calc(var(--clients-head-h) + var(--clients-pagination-h) + ${MIN_ROWS * MIN_ROW_HEIGHT + 2}px)` } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando clientes…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : clients.length === 0 ? (
        hasRecords ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhum cliente encontrado"
          />
        ) : (
          <ListEmptyState
            description="Os clientes cadastrados aparecerão aqui."
            icon={Users}
            style={statusStyle}
            title="Nenhum cliente encontrado."
          />
        )
      ) : (
        <>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[880px]/clients:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Clientes</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  <TableHead className={cn(headClasses, "w-[16%] @min-[1400px]/clients:w-[16.5%]")} scope="col">Nome</TableHead>
                  <TableHead className={cn(headClasses, "w-[204px] @min-[1200px]/clients:w-[228px] @min-[1400px]/clients:w-[18%]")} scope="col">CPF/CNPJ</TableHead>
                  <TableHead className={headClasses} scope="col">Endereço</TableHead>
                  <TableHead className={cn(headClasses, "w-[128px] @min-[1200px]/clients:w-[160px] @min-[1400px]/clients:w-[14%]")} scope="col">Contato</TableHead>
                  <TableHead className={cn(headClasses, "w-[136px] px-2 text-center whitespace-nowrap @min-[1200px]/clients:w-[156px] @min-[1200px]/clients:px-2 @min-[1400px]/clients:w-[max(156px,11.5%)]")} scope="col">Qtd por OS</TableHead>
                  <TableHead className={cn(headClasses, "w-[96px] text-center @min-[1200px]/clients:w-[128px] @min-[1400px]/clients:w-[11%]")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[104px] text-center @min-[1200px]/clients:w-[110px]")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client) => (
                  <TableRow className={cn(highlightTransitionClasses, client.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={client.id} key={client.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}>
                      <TruncatedText lines={2} text={client.name} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <div className="flex items-center justify-between gap-3">
                        <ClientDocument document={client.document} />
                        {client.personType && <ClientPersonTypeBadge personType={client.personType} />}
                      </div>
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <div className="flex min-w-0 flex-col gap-1">
                        {client.address.street ? <TruncatedText className="text-soft-black" text={client.address.street} /> : <MissingValue />}
                        {formatDistrict(client.address) && (
                          <TruncatedText className={secondaryTextClasses} text={formatDistrict(client.address)}>
                            <AddressDistrict address={client.address} />
                          </TruncatedText>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <div className="flex flex-col gap-1.5 whitespace-nowrap tabular-nums">
                        <span className="text-[13px] leading-4 text-soft-black">{client.primaryPhone ? displayPhone(client.primaryPhone) : <MissingValue />}</span>
                        {client.secondaryPhone && <span className={secondaryTextClasses}>{displayPhone(client.secondaryPhone)}</span>}
                      </div>
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <CountBadge count={client.serviceOrderCount} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <StatusBadge active={client.active} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <ClientActions className="justify-center" client={client} onEdit={onEdit} onToggleActive={onToggleActive} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Clientes" className="m-0 grid list-none gap-3 p-3 @min-[600px]/clients:grid-cols-2 @min-[880px]/clients:hidden">
            {clients.map((client) => (
              <li className="min-w-0" key={client.id}>
                <article className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, client.id === highlightedId && highlightedCardClasses)} data-record-id={client.id}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="m-0 min-w-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{client.name}</h3>
                    {client.personType && <ClientPersonTypeBadge personType={client.personType} />}
                  </div>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail label="CPF/CNPJ"><ClientDocument document={client.document} /></CardDetail>
                    <CardDetail icon={<Phone aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Contato">
                      <span className="block tabular-nums">{client.primaryPhone ? displayPhone(client.primaryPhone) : <MissingValue />}</span>
                      {client.secondaryPhone && <span className={cn("block tabular-nums", secondaryTextClasses)}>{displayPhone(client.secondaryPhone)}</span>}
                    </CardDetail>
                    <CardDetail className="col-span-2" icon={<MapPin aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Endereço">
                      <span className="block">{client.address.street ?? <MissingValue />}</span>
                      {formatDistrict(client.address) && <span className={cn("block", secondaryTextClasses)}><AddressDistrict address={client.address} /></span>}
                    </CardDetail>
                    <CardDetail label="Status"><StatusBadge active={client.active} className="w-[104px]" /></CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-secondary pt-2">
                    <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-stratus-blue-primary">
                      Ordens de serviço: <CountBadge count={client.serviceOrderCount} />
                    </p>
                    <ClientActions client={client} onEdit={onEdit} onToggleActive={onToggleActive} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--clients-pagination-h) flex-none px-3"
            label="Paginação dos clientes"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </>
      )}
    </div>
  )
}
