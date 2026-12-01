import { NewServiceOrderForm } from "../components/service-orders/NewServiceOrderForm"
import { formPageClasses, formPageTitleClasses } from "../components/ui/form-layout"
import { cn } from "../lib/utils"

export function NewServiceOrder() {
  return (
    <div className={cn(formPageClasses, "min-[1280px]:h-full min-[1280px]:min-h-0")}>
      <header className="min-[1280px]:flex-none">
        <h1 className={formPageTitleClasses} id="new-service-order-title">
          Nova Ordem de Serviço
        </h1>
      </header>

      <NewServiceOrderForm />
    </div>
  )
}
