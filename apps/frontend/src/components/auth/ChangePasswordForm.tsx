import { LoaderCircle } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { useNavigate } from "react-router"
import { useSignOut } from "../../hooks/useSignOut"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { changePassword } from "../../services/auth-api"
import { endSession } from "../../services/auth/session"
import { InvalidCredentialsError, RuleViolationError, UnauthorizedError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { PasswordField } from "../ui/form-field"
import { AuthErrorAlert } from "./AuthErrorAlert"
import {
  changePasswordApiFields,
  changePasswordFormSchema,
  emptyChangePasswordForm,
  type ChangePasswordFormField,
} from "./change-password-form-schema"

const fields = ["currentPassword", "newPassword", "confirmPassword"] satisfies ChangePasswordFormField[]

const fieldId = (field: ChangePasswordFormField) => `change-password-${field}`

function fieldErrorsFrom(error: ApiError): Partial<Record<ChangePasswordFormField, string>> {
  if (error instanceof InvalidCredentialsError) return { currentPassword: "Senha atual incorreta." }
  if (error instanceof RuleViolationError) return { newPassword: error.message }
  if (error instanceof ValidationError) return mapApiFieldErrors(error.fields, changePasswordApiFields, "A API não aceitou este valor. Revise o campo.")
  return {}
}

export function ChangePasswordForm({ email }: { email: string }) {
  const form = useZodForm(changePasswordFormSchema, emptyChangePasswordForm)
  const navigate = useNavigate()
  const { toast } = useToast()
  const { signOut, signingOut } = useSignOut()
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const busy = submitting || signingOut

  const bind = (field: ChangePasswordFormField) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLInputElement>) => form.setValue(field, event.target.value),
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return

    const invalidField = form.validateFields(fields)
    if (invalidField) {
      document.getElementById(fieldId(invalidField))?.focus()
      return
    }

    setSubmitting(true)
    setFormError(null)

    try {
      await changePassword(form.values.currentPassword, form.values.newPassword)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError instanceof UnauthorizedError) return

      const fieldErrors = fieldErrorsFrom(apiError)
      flushSync(() => {
        setSubmitting(false)
        form.setFieldErrors(fieldErrors)
        if (Object.keys(fieldErrors).length === 0) setFormError(apiError.message)
      })
      const firstInvalidField = fields.find((field) => field in fieldErrors)
      document.getElementById(fieldId(firstInvalidField ?? "currentPassword"))?.focus()
      return
    }

    // a troca de senha revoga todos os tokens; é preciso entrar de novo com a senha nova
    endSession("logout")
    toast({ variant: "success", title: "Senha alterada!", description: "Entre novamente com a nova senha." })
    navigate("/login", { replace: true })
  }

  return (
    <form
      aria-busy={busy}
      aria-describedby="change-password-description"
      aria-labelledby="change-password-title"
      className="flex w-full max-w-[500px] min-w-0 flex-col items-center gap-8 rounded-2xl border-[0.5px] border-[#eef1f7] bg-white p-6 shadow-[0_2px_10px_rgb(0_0_0_/_10%)] max-[479px]:gap-6 max-[479px]:px-5"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="flex w-full min-w-0 flex-col gap-3 text-center">
        <h1 className="m-0 text-[32px] leading-[normal] font-semibold text-stratus-blue-primary min-[480px]:text-4xl" id="change-password-title">
          Trocar senha
        </h1>
        <p className="m-0 text-sm leading-5 text-dark-gray-badge [overflow-wrap:anywhere]" id="change-password-description">
          Para continuar, defina uma nova senha para <strong className="font-semibold text-soft-black">{email}</strong>.
        </p>
      </div>

      <fieldset className="m-0 flex w-full min-w-0 flex-col gap-8 border-0 p-0 max-[479px]:gap-6" disabled={busy}>
        <legend className="sr-only">Nova senha</legend>
        <input autoComplete="username" hidden readOnly type="email" value={email} />
        <PasswordField {...bind("currentPassword")} autoComplete="current-password" label="Senha atual" placeholder="Digite a senha atual ou temporária" required />
        <PasswordField {...bind("newPassword")} autoComplete="new-password" label="Nova senha" placeholder="Digite a nova senha" required />
        <PasswordField {...bind("confirmPassword")} autoComplete="new-password" label="Confirmar nova senha" placeholder="Digite a nova senha novamente" required />
        {formError && <AuthErrorAlert message={formError} />}
      </fieldset>

      <div className="flex w-full items-center justify-between gap-3">
        <button className={secondaryActionClasses} disabled={busy} onClick={() => void signOut()} type="button">
          Sair
        </button>
        <button aria-disabled={busy || undefined} className={primaryActionClasses} type="submit">
          {submitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
              Salvando…
            </>
          ) : "Salvar senha"}
        </button>
      </div>
    </form>
  )
}
