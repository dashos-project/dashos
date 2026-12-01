import { LoaderCircle } from "lucide-react"
import { useState, type FormEvent } from "react"
import { cn } from "../../lib/utils"
import type { ProductItem } from "../../types/product"
import { formatCurrency } from "../../utils/format-currency"
import { fromCents, toCents } from "../../utils/money"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormModal, FormModalContent } from "../ui/form-modal"
import { MoneyField } from "../ui/money-field"
import { QuantityStepper } from "../ui/quantity-stepper"
import { ProductCatalog } from "./ProductCatalog"

interface SaleAddProductModalProps {
  pending: boolean
  onAdd: (produtoId: string, quantidade: number, valorUnitario?: number) => Promise<boolean>
  onClose: () => void
}

export function SaleAddProductModal({ pending, onAdd, onClose }: SaleAddProductModalProps) {
  const [selected, setSelected] = useState<ProductItem | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [priceCents, setPriceCents] = useState<number | null>(null)

  const select = (product: ProductItem) => {
    setSelected(product)
    setQuantity(1)
    setPriceCents(product.salePrice === null ? null : toCents(product.salePrice))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected || pending) return
    if (await onAdd(selected.id, quantity, priceCents === null ? undefined : fromCents(priceCents))) onClose()
  }

  return (
    <FormModal onOpenChange={(open) => { if (!open && !pending) onClose() }} open>
      <FormModalContent
        className="max-w-[720px]"
        closeDisabled={pending}
        description="Busque um produto, defina a quantidade e o preço unitário."
        footer={(
          <>
            <button className={secondaryActionClasses} disabled={pending} onClick={onClose} type="button">Cancelar</button>
            <button aria-disabled={pending || undefined} className={primaryActionClasses} disabled={!selected} form="sale-add-product" type="submit">
              {pending ? <><LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />Adicionando…</> : "Adicionar"}
            </button>
          </>
        )}
        title="Adicionar produto"
      >
        <form className="flex min-w-0 flex-col gap-5" id="sale-add-product" onSubmit={(event) => void handleSubmit(event)}>
          <ProductCatalog
            className="max-h-[300px]"
            onSelect={select}
            productState={(product) => ({ selected: product.id === selected?.id, inCart: 0 })}
            searchId="sale-add-product-search"
          />

          {selected && (
            <div className={cn("grid min-w-0 gap-4 rounded-xl border-[0.8px] border-botticcelli-blue p-4 min-[560px]:grid-cols-[minmax(0,1fr)_auto_180px] min-[560px]:items-end")}>
              <div className="min-w-0">
                <p className="m-0 text-sm font-semibold text-soft-black [overflow-wrap:anywhere]">{selected.name}</p>
                <p className="m-0 text-xs text-dark-gray-badge">{selected.code} · {selected.currentStock} em estoque · {selected.salePrice === null ? "sem preço" : formatCurrency(selected.salePrice)}</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-soft-black">Quantidade</span>
                <QuantityStepper className="h-10 self-start px-1" disabled={pending} itemName={selected.name} max={selected.currentStock} onChange={setQuantity} value={quantity} />
              </div>
              <MoneyField disabled={pending} id="sale-add-product-price" label="Preço unitário" onValueChange={setPriceCents} valueCents={priceCents} />
            </div>
          )}
        </form>
      </FormModalContent>
    </FormModal>
  )
}
