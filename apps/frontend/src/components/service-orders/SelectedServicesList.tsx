import { Trash2 } from "lucide-react"
import { useState, type ReactNode } from "react"
import { cn } from "../../lib/utils"
import { formatCurrency } from "../../utils/format-currency"
import { TablePagination } from "../TablePagination"
import { QuantityStepper } from "../ui/quantity-stepper"

function formatPrice(value: number | null, missingLabel: string) {
  return value === null ? missingLabel : formatCurrency(value)
}

export function ListTotalRow({ total, className }: { total: ListTotal, className?: string }) {
  return (
    <dl className={cn("m-0 flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-[0.8px] border-botticcelli-blue pt-3 pb-2", className)}>
      <dt className="text-sm leading-5 font-semibold text-soft-black">{total.label}</dt>
      <dd className="m-0 text-base leading-5 font-bold whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(total.value)}</dd>
    </dl>
  )
}

interface ListedService {
  id: string | number
  name: string
}

export interface ListQuantity<Item> {
  value: (item: Item) => number
  onChange: (item: Item, quantity: number) => void
  // limite fixo ou por item (ex.: saldo em estoque de cada peça)
  max?: number | ((item: Item) => number)
  disabled?: boolean
}

export interface ListTotal {
  label: string
  value: number
}

interface SelectedServicesListProps<Item extends ListedService> {
  services: readonly Item[]
  // ausente: os itens são listados só pelo nome (ex.: peças incluídas no valor do serviço)
  price?: (service: Item) => number | null
  label: string
  // total de todos os itens (não só da página); quem usa a lista informa a fonte do valor
  total?: ListTotal
  onRemove?: (service: Item) => void
  // restringe a remoção a parte dos itens, quando a lista mistura itens removíveis e fixos
  canRemove?: (service: Item) => boolean
  removeDisabled?: boolean
  removeTitle?: string
  missingPriceLabel?: string
  pageSize?: number
  className?: string
  // informações complementares exibidas abaixo do nome (ex.: situação do item)
  meta?: (service: Item) => ReactNode
  // controle de quantidade entre o nome e o valor (ex.: peças)
  quantity?: ListQuantity<Item>
}

export function SelectedServicesList<Item extends ListedService>({
  services,
  price,
  label,
  total,
  onRemove,
  canRemove,
  removeDisabled = false,
  removeTitle = "Remover serviço",
  missingPriceLabel = "Sem preço base",
  pageSize,
  className,
  meta,
  quantity,
}: SelectedServicesListProps<Item>) {
  const [page, setPage] = useState(1)
  const pageCount = pageSize ? Math.max(1, Math.ceil(services.length / pageSize)) : 1
  const currentPage = Math.min(page, pageCount)
  const visible = pageSize ? services.slice((currentPage - 1) * pageSize, currentPage * pageSize) : services

  return (
    <div className={cn("flex min-w-0 flex-col gap-4 rounded-xl border-[0.8px] border-light-gray-badge bg-white px-4 py-1.5", className)}>
      <ul aria-label={label} className="m-0 flex list-none flex-col p-0">
        {visible.map((service) => (
          <li
            // com quantidade, os controles descem para a linha de baixo quando o nome não cabe ao lado deles
            className={cn(
              "flex min-w-0 items-center justify-between gap-4 border-b-[0.5px] border-gray-secondary py-3 last:border-b-0",
              quantity && "flex-wrap gap-y-2",
            )}
            key={service.id}
          >
            {meta ? (
              <span className={cn("flex min-w-0 flex-col gap-1", quantity && "flex-[1_1_10rem]")}>
                <span className="text-sm leading-[normal] text-soft-black [overflow-wrap:anywhere]">{service.name}</span>
                {meta(service)}
              </span>
            ) : <span className={cn("min-w-0 text-sm leading-[normal] text-soft-black [overflow-wrap:anywhere]", quantity && "flex-[1_1_10rem]")}>{service.name}</span>}
            <span className={cn("flex flex-none items-center gap-4 min-[768px]:gap-16", quantity && "ml-auto min-[768px]:gap-8")}>
              {quantity && (
                <QuantityStepper
                  disabled={quantity.disabled}
                  itemName={service.name}
                  max={typeof quantity.max === "function" ? quantity.max(service) : quantity.max}
                  onChange={(next) => quantity.onChange(service, next)}
                  value={quantity.value(service)}
                />
              )}
              {price && (
                <span className={cn("text-sm leading-[normal] font-medium whitespace-nowrap text-stratus-blue-primary tabular-nums", quantity && "min-w-[5.5rem] text-right")}>
                  {formatPrice(price(service), missingPriceLabel)}
                </span>
              )}
              {onRemove && (canRemove?.(service) ?? true) && (
                <button
                  aria-label={`Remover ${service.name}`}
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-danger-primary transition-colors hover:bg-light-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-50 min-[768px]:size-7 min-[768px]:bg-light-danger min-[768px]:hover:bg-danger-primary/15"
                  disabled={removeDisabled}
                  onClick={() => onRemove(service)}
                  title={removeTitle}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={16} />
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {pageCount > 1 && (
        <TablePagination className={total ? undefined : "pb-2"} label={`Paginação de ${label.toLocaleLowerCase("pt-BR")}`} onPageChange={setPage} page={currentPage} pageCount={pageCount} />
      )}
      {total && <ListTotalRow total={total} />}
    </div>
  )
}
