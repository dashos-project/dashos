import { ArrowLeft, Key, LoaderCircle } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { Link, useNavigate } from "react-router"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useReportDirty } from "../../hooks/useDiscardGuard"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { createUser, updateUser } from "../../services/users-api"
import type { User, UserRole } from "../../types/user"
import { mapApiFieldErrors } from "../../utils/api-field-errors"
import { formatPhone } from "../../utils/br-formats"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection, SegmentedField, SelectField, TextField } from "../ui/form-field"
import { formCardClasses, formDialogClasses, formDialogFieldsetClasses, formDialogScrollClasses, formFieldsPanelClasses } from "../ui/form-layout"
import { TemporaryPasswordDialog } from "./TemporaryPasswordDialog"
import {
  emptyUserForm,
  toCreateUserPayload,
  toUpdateUserPayload,
  toUserFormValues,
  USER_PROFILES,
  userApiFields,
  userFormSchema,
  type UserFormField,
} from "./user-form-schema"

type UserTextField = Exclude<UserFormField, "profile" | "status">

const fields = ["name", "profile", "phone", "email", "status"] satisfies UserFormField[]

const profileOptions = USER_PROFILES.map((profile) => ({ value: profile, label: profile }))

const statusOptions = [
  { value: "active", label: "Ativo", tone: "success" },
  { value: "inactive", label: "Inativo", tone: "neutral" },
] as const

const compactSectionClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-3"

const fieldId = (field: UserFormField) => `user-${field}`

const DUPLICATED_EMAIL_MESSAGE = "Já existe um usuário cadastrado com este e-mail."

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function fieldErrorsFrom(error: ApiError): Partial<Record<UserFormField, string>> {
  if (error instanceof ConflictError) return { email: DUPLICATED_EMAIL_MESSAGE }
  if (error instanceof ValidationError) return mapApiFieldErrors(error.fields, userApiFields, "A API não aceitou este valor. Revise o campo.")
  return {}
}

interface CreatedCredentials {
  id: string
  name: string
  email: string
  password: string
}

interface NewUserFormProps {
  editing?: {
    user: User
    isCurrentUser: boolean
    onSave: (user: User) => void
    onCancel: () => void
  }
  // cadastro rápido com perfil predefinido (ex.: técnico durante a abertura de uma OS); o usuário nasce ativo
  quickCreate?: {
    profile: UserRole
    onCreated: (user: User, temporaryPassword: string) => void
    onCancel: () => void
    onDirtyChange?: (dirty: boolean) => void
  }
}

export function NewUserForm({ editing, quickCreate }: NewUserFormProps) {
  const navigate = useNavigate()
  const inDialog = Boolean(editing || quickCreate)
  const form = useZodForm(
    userFormSchema,
    editing ? toUserFormValues(editing.user) : quickCreate ? { ...emptyUserForm, profile: quickCreate.profile, status: "active" } : emptyUserForm,
  )
  useReportDirty(form.isDirty, quickCreate?.onDirtyChange)
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null)
  const locksOwnAccess = editing?.isCurrentUser ?? false

  const bind = (field: UserTextField, format?: (value: string) => string) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    autoComplete: "off",
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      form.setValue(field, format ? format(event.target.value) : event.target.value)
    },
  })

  const finishCreation = () => {
    if (!credentials) return
    navigate("/usuarios", { state: { highlightId: credentials.id } satisfies RecordHighlightState })
  }

  const showSubmitError = (error: ApiError, userName: string) => {
    const fieldErrors = fieldErrorsFrom(error)
    flushSync(() => {
      setSubmitting(false)
      form.setFieldErrors(fieldErrors)
    })
    const firstInvalidField = fields.find((field) => field in fieldErrors)
    if (firstInvalidField) focusElement(fieldId(firstInvalidField))

    toast({
      variant: "error",
      title: editing ? "Falha ao salvar" : "Falha no cadastro",
      description: (
        <>
          Não foi possível {editing ? "salvar" : "criar"} o usuário <strong className="font-medium">{userName}</strong>.
          <br />
          {error instanceof ConflictError ? DUPLICATED_EMAIL_MESSAGE : error.message}
        </>
      ),
    })
  }

  const saveChanges = async (user: User) => {
    const payload = toUpdateUserPayload(user, form.values)
    if (!payload) return
    if (Object.keys(payload).length === 0) {
      toast({ variant: "info", title: "Nenhuma alteração", description: "Os dados do usuário não foram alterados." })
      editing?.onCancel()
      return
    }

    setSubmitting(true)
    try {
      const updated = await updateUser(user.id, payload)
      setSubmitting(false)
      editing?.onSave(updated)
      toast({
        variant: "success",
        title: "Usuário atualizado!",
        description: <>As alterações em <strong className="font-semibold">{updated.name}</strong> foram salvas.</>,
      })
    } catch (error) {
      showSubmitError(toApiError(error), user.name)
    }
  }

  const create = async () => {
    const payload = toCreateUserPayload(form.values)
    if (!payload) return

    setSubmitting(true)
    try {
      const { user, temporaryPassword } = await createUser(payload)
      flushSync(() => setSubmitting(false))
      if (quickCreate) {
        quickCreate.onCreated(user, temporaryPassword)
        return
      }
      setCredentials({ id: user.id, name: user.name, email: user.email, password: temporaryPassword })
    } catch (error) {
      showSubmitError(toApiError(error), payload.nomeCompleto)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // no cadastro rápido o formulário fica num portal dentro de outro formulário, e o submit propagaria pela árvore do React
    event.stopPropagation()
    if (submitting) return

    const invalidField = form.validateFields(fields)
    if (invalidField) {
      focusElement(fieldId(invalidField))
      return
    }

    if (editing) void saveChanges(editing.user)
    else void create()
  }

  return (
    <>
      <form
        aria-busy={submitting}
        aria-labelledby={editing ? "edit-user-title" : quickCreate ? "quick-user-title" : "new-user-title"}
        className={inDialog ? formDialogClasses : formCardClasses}
        noValidate
        onSubmit={handleSubmit}
      >
        <fieldset className={cn("m-0 flex min-w-0 flex-col border-0 p-0", inDialog && formDialogFieldsetClasses)} disabled={submitting}>
          <legend className="sr-only">Dados do usuário</legend>

          <div className={cn(formFieldsPanelClasses, "gap-6 [@media(min-width:1280px)_and_(max-height:999px)]:gap-5", inDialog && formDialogScrollClasses)}>
            <FormSection className={compactSectionClasses} id="user-identification" title="Identificação do usuário">
              <div className="grid gap-x-6 gap-y-4 @min-[560px]/fields:grid-cols-[minmax(0,3fr)_minmax(180px,1fr)]">
                <TextField {...bind("name")} label="Nome" placeholder="Digite o nome do usuário" required />
                <SelectField
                  disabled={submitting || locksOwnAccess || Boolean(quickCreate)}
                  error={form.visibleError("profile")}
                  id={fieldId("profile")}
                  label="Perfil"
                  name="profile"
                  onBlur={() => form.blur("profile")}
                  onValueChange={(profile) => form.setValue("profile", profile)}
                  options={profileOptions}
                  placeholder="Selecione"
                  required
                  value={form.values.profile}
                />
              </div>
            </FormSection>

            <FormSection className={compactSectionClasses} id="user-contact" title="Contato">
              <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-[minmax(160px,1fr)_minmax(0,2.6fr)]">
                <TextField {...bind("phone", formatPhone)} inputMode="tel" label="Telefone (opcional)" maxLength={15} placeholder="(00) 00000-0000" type="tel" />
                <TextField
                  {...bind("email")}
                  autoCapitalize="none"
                  disabled={Boolean(editing)}
                  inputMode="email"
                  label="E-mail"
                  maxLength={180}
                  placeholder="email@exemplo.com"
                  required
                  spellCheck={false}
                  title={editing ? "O e-mail identifica o acesso do usuário e não pode ser alterado." : undefined}
                  type="email"
                />
              </div>

              <SegmentedField
                disabled={locksOwnAccess || Boolean(quickCreate)}
                error={form.visibleError("status")}
                hint={
                  locksOwnAccess ? "Você não pode alterar o próprio perfil nem desativar o próprio usuário."
                    : quickCreate ? "O usuário é criado ativo para que possa ser atribuído."
                      : undefined
                }
                id={fieldId("status")}
                label="Status"
                name="status"
                onValueChange={(status) => form.setValue("status", status)}
                options={statusOptions}
                value={form.values.status}
              />
            </FormSection>

            {!editing && (
              <div className="flex min-w-0 gap-2.5 rounded-xl border-[0.8px] border-light-gray-badge bg-white" role="note">
                <span className="flex w-[58px] flex-none items-center justify-center rounded-l-[11px] bg-light-navy-blue-badge p-2 text-stratus-blue-primary">
                  <Key aria-hidden="true" size={24} />
                </span>
                <div className="flex min-w-0 flex-col gap-3 py-4 pr-4 min-[768px]:p-6">
                  <p className="m-0 text-sm leading-[normal] font-semibold text-stratus-blue-primary">Senha temporária gerada automaticamente</p>
                  <p className="m-0 text-[13px] leading-[normal] text-dark-gray-badge">
                    O usuário cadastrado receberá um e-mail com a senha temporária para fazer o primeiro acesso.
                  </p>
                </div>
              </div>
            )}
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3">
          {editing || quickCreate ? (
            <button className={secondaryActionClasses} disabled={submitting} onClick={(editing ?? quickCreate)?.onCancel} type="button">Cancelar</button>
          ) : (
            <Link className={secondaryActionClasses} to="/usuarios">
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </Link>
          )}
          <button aria-disabled={submitting || undefined} className={primaryActionClasses} type="submit">
            {submitting ? (
              <>
                <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
                {editing ? "Salvando…" : "Criando…"}
              </>
            ) : editing ? "Salvar alterações" : "Criar"}
          </button>
        </div>
      </form>

      {!inDialog && <TemporaryPasswordDialog credentials={credentials} onClose={finishCreation} />}
    </>
  )
}
