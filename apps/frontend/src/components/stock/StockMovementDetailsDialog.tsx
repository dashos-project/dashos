import type { ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { StockMovement } from "../../types/stock"
import { formatCurrency } from "../../utils/format-currency"
import { formatUnits, movementKindLabels, movementKindOf, signedQuantity } from "../../utils/stock"
import { EditRecordDialog } from "../EditRecordDialog"
import { MissingValue } from "../MissingValue"
import { secondaryActionClasses } from "../ui/form-actions"
import { MovementQuantityPill, StockItemKindBadge } from "./StockBadges"
import { MovementOriginLabel } from "./StockMovementsTable"

function Detail({ label, children, className }: { label: string, children: ReactNode, className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-semibold text-stratus-blue-primary">{label}</dt>
      <dd className="m-0 mt-1 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
}

export function StockMovementDetailsDialog({ movement, onClose }: { movement: StockMovement | null, onClose: () => void }) {
  return (
    <EditRecordDialog onClose={onClose} open={movement !== null} title="Detalhes da movimentação" titleId="stock-movement-details-title">
      {movement && (
        <div className="flex min-h-0 min-w-0 flex-col gap-6">
          <div className="flex min-w-0 flex-col gap-4 overflow-y-auto overscroll-contain min-[768px]:rounded-2xl min-[768px]:border-[0.8px] min-[768px]:border-light-gray-badge min-[768px]:p-6">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 text-xs font-semibold tracking-wide text-dark-gray-badge uppercase">
                  {movementKindLabels[movementKindOf(movement.type)]} · {movement.type.name}
                </p>
                <h3 className="m-0 mt-1 text-lg font-semibold text-stratus-blue-primary [overflow-wrap:anywhere]">{movement.item.name}</h3>
              </div>
              <MovementQuantityPill className="px-3 py-1 text-sm" signedQuantity={signedQuantity(movement)} />
            </div>

            <dl className="m-0 grid gap-x-6 gap-y-4 min-[480px]:grid-cols-2 min-[768px]:grid-cols-3">
              <Detail label="Código do item">{movement.item.code ?? <MissingValue />}</Detail>
              <Detail label="Tipo de item"><StockItemKindBadge className="w-auto px-3" kind={movement.item.kind} /></Detail>
              <Detail label="Quantidade">{formatUnits(movement.quantity)}</Detail>
              <Detail label="Custo unitário">{movement.unitCost === null ? <MissingValue /> : formatCurrency(movement.unitCost)}</Detail>
              <Detail label="Custo total">{movement.unitCost === null ? <MissingValue /> : formatCurrency(movement.totalCost)}</Detail>
              <Detail label="Fornecedor">{movement.supplier?.name ?? <MissingValue />}</Detail>
              <Detail label="Origem"><MovementOriginLabel movement={movement} /></Detail>
              <Detail label="Responsável">{movement.user.name}</Detail>
              <Detail label="Data da movimentação"><span className="tabular-nums">{formatDateTime(movement.date)}</span></Detail>
              <Detail className="min-[480px]:col-span-2 min-[768px]:col-span-3" label="Observações">
                {movement.notes ? <span className="whitespace-pre-line">{movement.notes}</span> : <MissingValue />}
              </Detail>
            </dl>
          </div>
          <p className="m-0 text-xs text-dark-gray-badge">Movimentações não podem ser editadas. Para corrigir um lançamento, registre um ajuste de estoque.</p>
          <div className="flex justify-end">
            <button className={secondaryActionClasses} onClick={onClose} type="button">Fechar</button>
          </div>
        </div>
      )}
    </EditRecordDialog>
  )
}
