import { NewServiceForm } from "../components/services/NewServiceForm"
import { formPageClasses, formPageTitleClasses } from "../components/ui/form-layout"

export function NewService() {
  return (
    <div className={formPageClasses}>
      <header>
        <h1 className={formPageTitleClasses} id="new-service-title">
          Novo serviço
        </h1>
      </header>

      <NewServiceForm />
    </div>
  )
}
