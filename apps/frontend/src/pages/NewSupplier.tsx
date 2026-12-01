import { NewSupplierForm } from "../components/suppliers/NewSupplierForm"
import { formPageClasses, formPageTitleClasses } from "../components/ui/form-layout"
import { cn } from "../lib/utils"

export function NewSupplier() {
  return (
    <div className={cn(formPageClasses, "min-[1280px]:h-full min-[1280px]:min-h-0")}>
      <header className="min-[1280px]:flex-none">
        <h1 className={formPageTitleClasses} id="new-supplier-title">
          Novo fornecedor
        </h1>
      </header>

      <NewSupplierForm />
    </div>
  )
}
