import { formPageClasses, formPageTitleClasses } from "../components/ui/form-layout"
import { NewUserForm } from "../components/users/NewUserForm"

export function NewUser() {
  return (
    <div className={formPageClasses}>
      <header>
        <h1 className={formPageTitleClasses} id="new-user-title">
          Novo usuário
        </h1>
      </header>

      <NewUserForm />
    </div>
  )
}
