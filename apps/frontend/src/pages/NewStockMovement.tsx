import { useSearchParams } from "react-router"
import { movementFiltersFrom } from "../components/stock/stock-links"
import { StockMovementForm } from "../components/stock/StockMovementForm"
import { formPageClasses, formPageTitleClasses } from "../components/ui/form-layout"
import { cn } from "../lib/utils"

export function NewStockMovement() {
  const [searchParams] = useSearchParams()
  const initialItemKind = movementFiltersFrom(searchParams).kind ?? "part"

  return (
    <div className={cn(formPageClasses, "min-[1280px]:h-full min-[1280px]:min-h-0")}>
      <header className="min-[1280px]:flex-none">
        <h1 className={formPageTitleClasses} id="new-movement-title">
          Nova movimentação
        </h1>
      </header>

      <StockMovementForm initialItemKind={initialItemKind} />
    </div>
  )
}
