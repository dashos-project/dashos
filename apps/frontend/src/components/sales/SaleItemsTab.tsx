import { Check, PackageOpen, Plus, SquarePen, Trash2, X } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { cn } from "../../lib/utils"
import type { SaleDetailItem, SaleTotals } from "../../types/sale"
import { formatCurrency } from "../../utils/format-currency"
import { fromCents, toCents } from "../../utils/money"
import { ListEmptyState } from "../ListStatus"
import { ServiceOrderDetailSection } from "../service-orders/ServiceOrderDetailSection"
import { secondaryActionClasses } from "../ui/form-actions"
import { MoneyField } from "../ui/money-field"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { SaleAddProductModal } from "./SaleAddProductModal"

interface SaleItemsTabProps {
  items: SaleDetailItem[]
  totals: SaleTotals
  editable: boolean
  pending: boolean
  onAddProduct: (produtoId: string, quantidade: number, valorUnitario?: number) => Promise<boolean>
  onRemoveProduct: (linhaId: string) => Promise<boolean>
  onApplyDiscount: (descontoTotal: number) => Promise<boolean>
}

const iconButtonClasses = "inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:opacity-50"
const headClasses = "h-11 px-3 py-0 text-sm whitespace-normal"
const cellClasses = "px-3 py-2.5 text-sm leading-5 [overflow-wrap:break-word]"

function RemoveButton({ item, disabled, onRemove }: { item: SaleDetailItem, disabled: boolean, onRemove: (item: SaleDetailItem) => void }) {
  return (
    <button
      aria-label={`Remover ${item.name}`}
      className={cn(iconButtonClasses, "text-danger-primary hover:bg-light-danger")}
      disabled={disabled}
      onClick={() => onRemove(item)}
      title="Remover"
      type="button"
    >
      <Trash2 aria-hidden="true" size={18} strokeWidth={1.6} />
    </button>
  )
}

function TotalRow({ label, children, strong = false }: { label: ReactNode, children: ReactNode, strong?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b-[0.5px] border-gray-secondary py-2.5 last:border-b-0", strong && "pt-3")}>
      <dt className={cn("min-w-0 text-sm text-soft-black", strong && "text-base font-semibold")}>{label}</dt>
      <dd className={cn("m-0 whitespace-nowrap tabular-nums", strong ? "text-xl font-bold text-stratus-blue-primary" : "text-sm font-medium text-soft-black")}>{children}</dd>
    </div>
  )
}

function DiscountEditor({ current, pending, onApply, onClose }: { current: number, pending: boolean, onApply: (value: number) => Promise<boolean>, onClose: () => void }) {
  const [cents, setCents] = useState<number | null>(toCents(current))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await onApply(fromCents(cents ?? 0))) onClose()
  }

  return (
    <form className="flex min-w-0 flex-1 items-end justify-end gap-2" onSubmit={(event) => void handleSubmit(event)}>
      <MoneyField className="w-full max-w-[180px]" disabled={pending} id="sale-discount" label={<span className="sr-only">Desconto total</span>} onValueChange={setCents} valueCents={cents} />
      <button aria-label="Aplicar desconto" className={cn(iconButtonClasses, "size-10 bg-stratus-blue-primary text-white hover:bg-regal-blue-primary")} disabled={pending} title="Aplicar" type="submit">
        <Check aria-hidden="true" size={18} />
      </button>
      <button aria-label="Cancelar alteração do desconto" className={cn(iconButtonClasses, "size-10 text-dark-gray-badge hover:bg-light-gray-primary")} disabled={pending} onClick={onClose} title="Cancelar" type="button">
        <X aria-hidden="true" size={18} />
      </button>
    </form>
  )
}

export function SaleItemsTab({ items, totals, editable, pending, onAddProduct, onRemoveProduct, onApplyDiscount }: SaleItemsTabProps) {
  const [adding, setAdding] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState(false)
  const removeItem = (item: SaleDetailItem) => void onRemoveProduct(item.id)
  const units = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="grid min-w-0 flex-1 content-start gap-3 min-[768px]:gap-4 @min-[960px]/tab:grid-cols-[minmax(0,1fr)_320px] @min-[960px]/tab:grid-rows-[1fr]">
      <ServiceOrderDetailSection id="sale-items" title={`Produtos vendidos (${items.length})`}>
        {editable && (
          <div className="flex justify-end">
            <button className={cn(secondaryActionClasses, "h-9 min-w-0 text-sm min-[768px]:h-9")} disabled={pending} onClick={() => setAdding(true)} type="button">
              <Plus aria-hidden="true" size={16} />
              Adicionar produto
            </button>
          </div>
        )}

        {items.length === 0 ? (
          <ListEmptyState description="Os produtos incluídos nesta venda aparecerão aqui." icon={PackageOpen} title="Nenhum produto na venda" />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-xl border-[0.8px] border-gray-secondary @min-[640px]/review:block [&>[data-slot=table-container]]:overflow-visible">
              <Table className="table-fixed">
                <caption className="sr-only">Produtos vendidos</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead className={cn(headClasses, "w-[15%]")} scope="col">Código</TableHead>
                    <TableHead className={headClasses} scope="col">Produto</TableHead>
                    <TableHead className={cn(headClasses, "w-[10%] text-center")} scope="col">Qtd.</TableHead>
                    <TableHead className={cn(headClasses, "w-[18%] text-right")} scope="col">Preço unit.</TableHead>
                    <TableHead className={cn(headClasses, "w-[18%] text-right")} scope="col">Total</TableHead>
                    {editable && <TableHead className={cn(headClasses, "w-[56px]")} scope="col"><span className="sr-only">Ações</span></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow className="odd:bg-grey-1" key={item.id}>
                      <TableCell className={cn(cellClasses, "font-semibold text-regal-blue-primary")}>{item.code}</TableCell>
                      <TableCell className={cn(cellClasses, "text-soft-black")}>{item.name}</TableCell>
                      <TableCell className={cn(cellClasses, "text-center tabular-nums")}>{item.quantity}</TableCell>
                      <TableCell className={cn(cellClasses, "text-right whitespace-nowrap tabular-nums")}>{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className={cn(cellClasses, "text-right font-semibold whitespace-nowrap tabular-nums")}>{formatCurrency(item.totalPrice)}</TableCell>
                      {editable && <TableCell className={cn(cellClasses, "text-center")}><RemoveButton disabled={pending} item={item} onRemove={removeItem} /></TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul aria-label="Produtos vendidos" className="m-0 flex list-none flex-col gap-2 p-0 @min-[640px]/review:hidden">
              {items.map((item) => (
                <li className="flex min-w-0 items-start gap-3 rounded-xl border-[0.8px] border-gray-secondary p-3" key={item.id}>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="m-0 text-sm font-semibold text-soft-black [overflow-wrap:anywhere]">{item.name}</p>
                    <p className="m-0 text-xs text-dark-gray-badge">{item.code}</p>
                    <p className="m-0 text-[13px] text-soft-black tabular-nums">{item.quantity} × {formatCurrency(item.unitPrice)}</p>
                  </div>
                  <p className="m-0 text-sm font-semibold whitespace-nowrap text-stratus-blue-primary tabular-nums">{formatCurrency(item.totalPrice)}</p>
                  {editable && <RemoveButton disabled={pending} item={item} onRemove={removeItem} />}
                </li>
              ))}
            </ul>
          </>
        )}
      </ServiceOrderDetailSection>

      <ServiceOrderDetailSection id="sale-totals" title="Valores">
        <dl className="m-0 flex flex-col">
          <TotalRow label={`Produtos (${units} ${units === 1 ? "unidade" : "unidades"})`}>{formatCurrency(totals.products)}</TotalRow>
          {totals.os > 0 && <TotalRow label="Ordem de serviço">{formatCurrency(totals.os)}</TotalRow>}
          <TotalRow label="Subtotal">{formatCurrency(totals.subtotal)}</TotalRow>
          <TotalRow
            label={(
              <span className="inline-flex items-center gap-1">
                Desconto
                {editable && !editingDiscount && (
                  <button aria-label="Alterar desconto" className={cn(iconButtonClasses, "size-7 text-regal-blue-primary hover:bg-light-gray-primary")} disabled={pending} onClick={() => setEditingDiscount(true)} title="Alterar desconto" type="button">
                    <SquarePen aria-hidden="true" size={15} strokeWidth={1.6} />
                  </button>
                )}
              </span>
            )}
          >
            {editingDiscount ? (
              <DiscountEditor current={totals.discount} onApply={onApplyDiscount} onClose={() => setEditingDiscount(false)} pending={pending} />
            ) : (
              <span className={totals.discount > 0 ? "text-danger-primary" : undefined}>{totals.discount > 0 ? `− ${formatCurrency(totals.discount)}` : formatCurrency(0)}</span>
            )}
          </TotalRow>
          <TotalRow label="Total" strong>{formatCurrency(totals.total)}</TotalRow>
        </dl>
      </ServiceOrderDetailSection>

      {adding && <SaleAddProductModal onAdd={onAddProduct} onClose={() => setAdding(false)} pending={pending} />}
    </div>
  )
}
