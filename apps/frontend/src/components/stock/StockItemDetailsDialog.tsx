import { ArrowDownUp, SquarePen } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { cn } from "../../lib/utils"
import type { StockItem } from "../../types/stock"
import { formatCurrency } from "../../utils/format-currency"
import { formatTimestampDate } from "../../utils/iso-date"
import { capitalize, formatPercent, formatUnits, profitMargin, stockItemLabels, stockLevel } from "../../utils/stock"
import { EditRecordDialog } from "../EditRecordDialog"
import { MissingValue } from "../MissingValue"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { StockLevelBadge, StockQuantityPill } from "./StockBadges"
import { movementsHref } from "./stock-links"

interface StockItemDetailsDialogProps {
  item: StockItem | null
  onClose: () => void
  onEdit: (item: StockItem) => void
}

function Detail({ label, children, className }: { label: string, children: ReactNode, className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-semibold text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-1 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function money(value: number | null) {
  return value === null ? <MissingValue /> : <span className="tabular-nums">{formatCurrency(value)}</span>
}

export function StockItemDetailsDialog({ item, onClose, onEdit }: StockItemDetailsDialogProps) {
  const labels = item ? stockItemLabels[item.kind] : stockItemLabels.part

  return (
    <EditRecordDialog onClose={onClose} open={item !== null} title={item ? `Detalhes d${labels.article} ${labels.singular}` : ""} titleId="stock-item-details-title">
      {item && <StockItemDetails item={item} onClose={onClose} onEdit={onEdit} />}
    </EditRecordDialog>
  )
}

function StockItemDetails({ item, onClose, onEdit }: { item: StockItem, onClose: () => void, onEdit: (item: StockItem) => void }) {
  const level = stockLevel(item.currentStock, item.minimumStock)
  const margin = profitMargin(item.costPrice, item.salePrice)
  const stockValue = item.costPrice === null ? null : item.costPrice * Math.max(item.currentStock, 0)
  const labels = stockItemLabels[item.kind]

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-4 overflow-y-auto overscroll-contain min-[768px]:rounded-2xl min-[768px]:border-[0.8px] min-[768px]:border-light-gray-badge min-[768px]:p-6">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 text-xs font-semibold tracking-wide text-dark-gray-badge uppercase">{capitalize(labels.singular)} · {item.code ?? "sem código"}</p>
            <h3 className="m-0 mt-1 text-lg font-semibold text-stratus-blue-primary [overflow-wrap:anywhere]">{item.name}</h3>
          </div>
          <StockLevelBadge active={item.active} className="w-auto px-3" level={level} />
        </div>

        <dl className="m-0 grid gap-x-6 gap-y-4 min-[480px]:grid-cols-2 min-[768px]:grid-cols-3">
          <Detail label="Qtd disponível"><StockQuantityPill level={level} quantity={item.currentStock} /></Detail>
          <Detail label="Estoque mínimo">{formatUnits(item.minimumStock)}</Detail>
          <Detail label="Valor em estoque (custo)">{money(stockValue)}</Detail>
          <Detail label="Custo unitário">{money(item.costPrice)}</Detail>
          <Detail label="Preço de venda">{money(item.salePrice)}</Detail>
          <Detail label="Margem de lucro">
            {margin === null ? <MissingValue /> : <span className={cn("font-semibold tabular-nums", margin < 0 ? "text-danger-primary" : "text-green-check-badge")}>{formatPercent(margin)}</span>}
          </Detail>
          {item.kind === "part" ? (
            <>
              <Detail label="Marca">{item.brand ?? <MissingValue />}</Detail>
              <Detail label="Modelo/compatibilidade">{item.model ?? <MissingValue />}</Detail>
            </>
          ) : (
            <Detail label="Categoria">{item.category ?? <MissingValue />}</Detail>
          )}
          <Detail label="Fornecedor">{item.supplier?.name ?? <MissingValue />}</Detail>
          <Detail label="Localização">{item.location ?? <MissingValue />}</Detail>
          <Detail label={`Cadastrad${labels.article} em`}>{formatTimestampDate(item.createdAt)}</Detail>
          <Detail className="min-[480px]:col-span-2 min-[768px]:col-span-3" label="Descrição">
            {item.description ? <span className="whitespace-pre-line">{item.description}</span> : <MissingValue />}
          </Detail>
        </dl>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className={secondaryActionClasses} onClick={onClose} type="button">Fechar</button>
        <div className="flex flex-wrap gap-3 max-[479px]:w-full">
          <Link className={secondaryActionClasses} to={movementsHref({ kind: item.kind, itemId: item.id })}>
            <ArrowDownUp aria-hidden="true" size={18} />
            Movimentações
          </Link>
          <button className={primaryActionClasses} onClick={() => onEdit(item)} type="button">
            <SquarePen aria-hidden="true" size={18} />
            Editar
          </button>
        </div>
      </div>
    </div>
  )
}
