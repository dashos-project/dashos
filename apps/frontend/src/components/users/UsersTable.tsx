import { Eye, EyeOff, Mail, Phone, Search, SearchX, SquarePen, Users } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { ApiError } from "../../services/http/errors/api-errors"
import type { User } from "../../types/user"
import { displayPhone } from "../../utils/br-formats"
import { profileLabel } from "../../utils/user-profile"
import { ComingSoonButton } from "../ComingSoonButton"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../ListStatus"
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip"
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

interface UsersTableProps {
  users: User[]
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
  currentUserId: string | null
  onEdit: (user: User) => void
  onToggleActive: (user: User) => void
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

// Quantas linhas cabem na altura disponível com a altura mínima de linha; a sobra é distribuída entre elas até a
// altura máxima. Arredondar para cima (ceil) podia exigir linhas abaixo do mínimo e gerar rolagem interna.
function fitRows(bodyHeight: number) {
  const rows = clamp(Math.floor(bodyHeight / MIN_ROW_HEIGHT), MIN_ROWS, MAX_ROWS)
  return { rows, rowHeight: clamp(Math.floor(bodyHeight / rows), MIN_ROW_HEIGHT, MAX_ROW_HEIGHT) }
}

const densityClasses = "[--users-head-h:61px] [--users-pagination-h:68px] [@media(min-width:1280px)_and_(max-height:999px)]:[--users-head-h:52px] [@media(min-width:1280px)_and_(max-height:999px)]:[--users-pagination-h:60px]"

const headClasses = "h-(--users-head-h) px-3 py-0 text-sm whitespace-normal @min-[1200px]/users:px-5 @min-[1200px]/users:text-base"
const cellClasses = "px-3 py-1 text-sm leading-[18px] whitespace-normal [overflow-wrap:break-word] @min-[1200px]/users:px-6"

const actionButtonClasses = "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-regal-blue-primary transition-colors duration-150 hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"

function roleOf(user: User) {
  return user.role ?? profileLabel(user.profileName)
}

interface UserActionsProps {
  user: User
  isCurrentUser: boolean
  onEdit: (user: User) => void
  onToggleActive: (user: User) => void
  className?: string
}

function UserActions({ user, isCurrentUser, onEdit, onToggleActive, className }: UserActionsProps) {
  const ToggleIcon = user.active ? EyeOff : Eye
  const toggleLabel = user.active ? "Desativar" : "Reativar"

  return (
    <div className={cn("flex items-center gap-[10px]", className)}>
      <ComingSoonButton className="size-8 rounded-lg text-regal-blue-primary" label={`Visualizar ${user.name}`}>
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
      </ComingSoonButton>
      <button aria-label={`Editar ${user.name}`} className={actionButtonClasses} onClick={() => onEdit(user)} title="Editar" type="button">
        <SquarePen aria-hidden="true" size={20} strokeWidth={1.5} />
      </button>
      {isCurrentUser ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button aria-disabled="true" aria-label={`Desativar ${user.name} (indisponível para o próprio usuário)`} className={cn(actionButtonClasses, "cursor-not-allowed text-dark-gray-badge hover:bg-transparent")} type="button">
              <EyeOff aria-hidden="true" size={20} strokeWidth={1.5} />
            </button>
          </TooltipTrigger>
          <TooltipContent sideOffset={6}>Você não pode desativar o próprio usuário</TooltipContent>
        </Tooltip>
      ) : (
        <button aria-label={`${toggleLabel} ${user.name}`} className={actionButtonClasses} onClick={() => onToggleActive(user)} title={toggleLabel} type="button">
          <ToggleIcon aria-hidden="true" size={20} strokeWidth={1.5} />
        </button>
      )}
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

export function UsersTable({ users, pageSize, onCapacityChange, page, pageCount, onPageChange, onClearSearch, loading, error, onRetry, hasRecords, currentUserId, onEdit, onToggleActive, highlightedId = null }: UsersTableProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [fitsViewport, setFitsViewport] = useState(() => window.matchMedia(VIEWPORT_FIT_QUERY).matches)
  const [fittedRowHeight, setFittedRowHeight] = useState(DEFAULT_ROW_HEIGHT)
  const rowHeight = fitsViewport ? fittedRowHeight : DEFAULT_ROW_HEIGHT
  const tableHeight = `calc(var(--users-head-h) + ${pageSize * rowHeight}px)`
  const statusStyle = fitsViewport ? undefined : { height: `calc(${tableHeight} + var(--users-pagination-h))` }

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
      const headHeight = parseFloat(styles.getPropertyValue("--users-head-h"))
      const paginationHeight = parseFloat(styles.getPropertyValue("--users-pagination-h"))
      const { rows, rowHeight: fitted } = fitRows(card.clientHeight - headHeight - paginationHeight)
      setFittedRowHeight(fitted)
      onCapacityChange(rows)
    })

    observer.observe(card)
    return () => observer.disconnect()
  }, [fitsViewport, onCapacityChange])

  return (
    <div
      className={cn("@container/users flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-secondary bg-white min-[1280px]:flex-1", densityClasses)}
      ref={cardRef}
      style={fitsViewport ? { minHeight: `calc(var(--users-head-h) + var(--users-pagination-h) + ${MIN_ROWS * MIN_ROW_HEIGHT + 2}px)` } : undefined}
    >
      {loading ? (
        <ListLoadingState label="Carregando usuários…" rowCount={pageSize} rowHeight={rowHeight} style={statusStyle} />
      ) : error ? (
        <ListErrorState error={error} onRetry={onRetry} style={statusStyle} />
      ) : users.length === 0 ? (
        hasRecords ? (
          <ListEmptyState
            actionLabel="Limpar busca e filtros"
            description="Revise a busca ou os filtros aplicados."
            icon={SearchX}
            onAction={onClearSearch}
            style={statusStyle}
            title="Nenhum usuário encontrado"
          />
        ) : (
          <ListEmptyState
            description="Os usuários cadastrados aparecerão aqui."
            icon={Users}
            style={statusStyle}
            title="Nenhum usuário encontrado."
          />
        )
      ) : (
        <>
          <div
            className="hidden overflow-y-auto overscroll-contain @min-[880px]/users:block min-[1280px]:min-h-0 min-[1280px]:flex-1 [&>[data-slot=table-container]]:overflow-visible"
            style={fitsViewport ? undefined : { height: tableHeight }}
          >
            <Table className="table-fixed">
              <caption className="sr-only">Usuários</caption>
              <TableHeader className="sticky top-0 z-[1]">
                <TableRow>
                  {/* Larguras mínimas em px até 1400px (perfil, telefone e ações não podem quebrar); acima disso, proporções
                      que distribuem a largura entre todas as colunas, e o E-mail fica com o restante. */}
                  <TableHead className={cn(headClasses, "w-[22%] @min-[1400px]/users:w-[19%]")} scope="col">Nome</TableHead>
                  <TableHead className={cn(headClasses, "w-[136px] text-center @min-[1200px]/users:w-[156px] @min-[1400px]/users:w-[14%]")} scope="col">Perfil</TableHead>
                  <TableHead className={cn(headClasses, "w-[140px] text-center @min-[1200px]/users:w-[164px] @min-[1400px]/users:w-[15%]")} scope="col">Contato</TableHead>
                  <TableHead className={headClasses} scope="col">E-mail</TableHead>
                  <TableHead className={cn(headClasses, "w-[112px] text-center @min-[1200px]/users:w-[136px] @min-[1400px]/users:w-[13%]")} scope="col">Status</TableHead>
                  <TableHead className={cn(headClasses, "w-[140px] text-center @min-[1200px]/users:w-[164px] @min-[1400px]/users:w-[12%]")} scope="col">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow className={cn(highlightTransitionClasses, user.id === highlightedId ? highlightedRowClasses : "odd:bg-grey-1")} data-record-id={user.id} key={user.id} style={{ height: rowHeight }}>
                    <TableCell className={cellClasses}>
                      <TruncatedText className="text-colors-black" lines={2} text={user.name} />
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center whitespace-nowrap text-colors-black")}>{roleOf(user)}</TableCell>
                    <TableCell className={cn(cellClasses, "text-center text-[13px] whitespace-nowrap text-soft-black tabular-nums")}>
                      {user.phone ? displayPhone(user.phone) : <MissingValue />}
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <span className="flex min-w-0 items-center gap-2 text-[13px] leading-[18px] text-colors-black @min-[1200px]/users:text-sm">
                        <Mail aria-hidden="true" className="flex-none text-soft-black" size={16} strokeWidth={1.5} />
                        <TruncatedText text={user.email} />
                      </span>
                    </TableCell>
                    <TableCell className={cn(cellClasses, "text-center")}>
                      <StatusBadge active={user.active} />
                    </TableCell>
                    <TableCell className={cellClasses}>
                      <UserActions className="justify-center" isCurrentUser={user.id === currentUserId} onEdit={onEdit} onToggleActive={onToggleActive} user={user} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul aria-label="Usuários" className="m-0 grid list-none content-start gap-3 p-3 @min-[600px]/users:grid-cols-2 @min-[880px]/users:hidden">
            {users.map((user) => (
              <li className="min-w-0" key={user.id}>
                <article className={cn("flex h-full flex-col gap-3 rounded-xl border border-gray-secondary bg-white p-[14px]", highlightTransitionClasses, user.id === highlightedId && highlightedCardClasses)} data-record-id={user.id}>
                  <h3 className="m-0 min-w-0 text-base font-semibold text-soft-black [overflow-wrap:break-word]">{user.name}</h3>
                  <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                    <CardDetail label="Perfil">{roleOf(user)}</CardDetail>
                    <CardDetail icon={<Phone aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="Contato">
                      <span className="block tabular-nums">{user.phone ? displayPhone(user.phone) : <MissingValue />}</span>
                    </CardDetail>
                    <CardDetail className="col-span-2" icon={<Mail aria-hidden="true" className="flex-none text-dark-gray-badge" size={14} />} label="E-mail">
                      {user.email}
                    </CardDetail>
                    <CardDetail label="Status"><StatusBadge active={user.active} className="w-[104px]" /></CardDetail>
                  </dl>
                  <div className="mt-auto flex items-center justify-end gap-3 border-t border-gray-secondary pt-2">
                    <UserActions isCurrentUser={user.id === currentUserId} onEdit={onEdit} onToggleActive={onToggleActive} user={user} />
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <TablePagination
            className="h-(--users-pagination-h) flex-none px-3"
            label="Paginação dos usuários"
            onPageChange={onPageChange}
            page={page}
            pageCount={pageCount}
          />
        </>
      )}
    </div>
  )
}
