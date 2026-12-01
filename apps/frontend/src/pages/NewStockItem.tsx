import { StockItemForm } from "../components/stock/StockItemForm"
import { formPageClasses, formPageTitleClasses } from "../components/ui/form-layout"
import { cn } from "../lib/utils"
import type { StockItemKind } from "../types/stock"
import { stockItemLabels } from "../utils/stock"

export function NewStockItem({ kind }: { kind: StockItemKind }) {
  const labels = stockItemLabels[kind]
  return (
    <div className={cn(formPageClasses, "min-[1280px]:h-full min-[1280px]:min-h-0")}>
      <header className="min-[1280px]:flex-none">
        <h1 className={formPageTitleClasses} id={`new-${kind}-title`}>
          Nov{labels.article} {labels.singular}
        </h1>
      </header>

      <StockItemForm key={kind} kind={kind} />
    </div>
  )
}
