import { LoaderCircle } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router"
import { loginSuccessState } from "../../hooks/useLoginSuccessToast"
import { useZodForm } from "../../hooks/useZodForm"
import { signIn } from "../../services/auth-api"
import { startSession } from "../../services/auth/session"
import { InvalidCredentialsError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { ComingSoonButton } from "../ComingSoonButton"
import { primaryActionClasses } from "../ui/form-actions"
import { PasswordField, TextField } from "../ui/form-field"
import { AuthErrorAlert, INVALID_CREDENTIALS_MESSAGE } from "./AuthErrorAlert"
import { emptyLoginForm, loginFormSchema, type LoginFormField } from "./login-form-schema"
import type { LoginRedirectState } from "./RequireSession"

const loginFields: LoginFormField[] = ["email", "password"]

const fieldId = (field: LoginFormField) => `login-${field}`

const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou ou foi encerrada. Entre novamente."

function readRedirectState(state: unknown): LoginRedirectState {
  if (typeof state !== "object" || state === null) return {}
  return {
    from: "from" in state && typeof state.from === "string" && state.from.startsWith("/") ? state.from : undefined,
    sessionExpired: "sessionExpired" in state && state.sessionExpired === true,
  }
}

export function LoginForm() {
  const form = useZodForm(loginFormSchema, emptyLoginForm)
  const navigate = useNavigate()
  const location = useLocation()
  const redirect = readRedirectState(location.state)
  const [submitting, setSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(redirect.sessionExpired ? SESSION_EXPIRED_MESSAGE : null)

  const bind = (field: LoginFormField) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLInputElement>) => form.setValue(field, event.target.value),
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const invalidField = form.validateFields(loginFields)
    if (invalidField) {
      document.getElementById(fieldId(invalidField))?.focus()
      return
    }

    setSubmitting(true)
    setAuthError(null)

    try {
      const session = await signIn(form.values.email.trim(), form.values.password)
      startSession(session)
      if (session.scope === "password-change") navigate("/trocar-senha", { replace: true })
      else navigate(redirect.from ?? "/", { replace: true, state: loginSuccessState })
    } catch (error) {
      const apiError = toApiError(error)
      setAuthError(apiError instanceof InvalidCredentialsError ? INVALID_CREDENTIALS_MESSAGE : apiError.message)
      setSubmitting(false)
      document.getElementById(fieldId("password"))?.focus()
    }
  }

  return (
    <form
      aria-busy={submitting}
      aria-labelledby="login-title"
      className="flex w-full max-w-[500px] min-w-0 flex-col items-center gap-8 rounded-2xl border-[0.5px] border-[#eef1f7] bg-white p-6 shadow-[0_2px_10px_rgb(0_0_0_/_10%)] max-[479px]:gap-6 max-[479px]:px-5"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <h1 className="m-0 w-full text-center text-[32px] leading-[normal] font-semibold text-stratus-blue-primary min-[480px]:text-4xl" id="login-title">
        Login
      </h1>

      <fieldset className="m-0 flex w-full min-w-0 flex-col gap-8 border-0 p-0 max-[479px]:gap-6" disabled={submitting}>
        <legend className="sr-only">Credenciais de acesso</legend>
        <TextField
          {...bind("email")}
          autoCapitalize="none"
          autoComplete="username"
          inputMode="email"
          label="E-mail"
          placeholder="Digite seu e-mail"
          required
          spellCheck={false}
          type="email"
        />
        <PasswordField {...bind("password")} autoComplete="current-password" label="Senha" placeholder="Digite sua senha" required />
        <div className="flex justify-end">
          <ComingSoonButton className="rounded-sm text-sm leading-[18px] font-semibold text-stratus-blue-primary" label="Esqueceu sua senha?">
            Esqueceu sua senha?
          </ComingSoonButton>
        </div>
        {authError && <AuthErrorAlert message={authError} />}
      </fieldset>

      <div className="flex w-full justify-center">
        <button aria-disabled={submitting || undefined} className={primaryActionClasses} type="submit">
          {submitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
              Entrando…
            </>
          ) : "Entrar"}
        </button>
      </div>
    </form>
  )
}
