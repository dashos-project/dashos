import { z } from "zod"
import { USER_PROFILE_IDS, type CreateUserPayload, type UpdateUserPayload } from "../../services/users-api"
import type { User, UserRole } from "../../types/user"
import { digitsOnly, formatPhone, getPhoneError } from "../../utils/br-formats"

const NAME_MIN_LENGTH = 3
const NAME_MAX_LENGTH = 150
const EMAIL_MAX_LENGTH = 180

export const USER_PROFILES = ["Administrador", "Técnico"] as const satisfies readonly UserRole[]

export const USER_STATUSES = ["active", "inactive"] as const

function toUserRole(value: string): UserRole | undefined {
  return USER_PROFILES.find((profile) => profile === value)
}

const requiredText = (message: string) => z.string().trim().min(1, message)

export const userFormSchema = z.object({
  name: requiredText("Informe o nome do usuário.")
    .min(NAME_MIN_LENGTH, `Use ao menos ${NAME_MIN_LENGTH} caracteres.`)
    .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres.`),
  profile: z.string().refine((value) => toUserRole(value) !== undefined, "Selecione o perfil."),
  phone: z.string().superRefine((value, ctx) => {
    if (digitsOnly(value).length === 0) return
    const error = getPhoneError(value)
    if (error) ctx.addIssue({ code: "custom", message: error })
  }),
  email: requiredText("Informe o e-mail.")
    .max(EMAIL_MAX_LENGTH, `Use no máximo ${EMAIL_MAX_LENGTH} caracteres.`)
    .pipe(z.email("Informe um e-mail válido, como nome@exemplo.com.")),
  status: z.enum(USER_STATUSES, "Selecione o status."),
})

export type UserFormField = keyof z.input<typeof userFormSchema>
export type UserFormValues = Record<UserFormField, string>

export const emptyUserForm: UserFormValues = {
  name: "",
  profile: "",
  phone: "",
  email: "",
  status: "active",
}

export const userApiFields = {
  perfilId: "profile",
  nomeCompleto: "name",
  email: "email",
  telefone: "phone",
  ativo: "status",
} as const satisfies Record<keyof CreateUserPayload, UserFormField>

function phonePayload(value: string) {
  return digitsOnly(value) ? formatPhone(value) : ""
}

export function toUserFormValues(user: User): UserFormValues {
  return {
    name: user.name,
    profile: user.role ?? "",
    phone: user.phone ? formatPhone(user.phone) : "",
    email: user.email,
    status: user.active ? "active" : "inactive",
  }
}

export function toCreateUserPayload(values: UserFormValues): CreateUserPayload | null {
  const role = toUserRole(values.profile)
  if (!role) return null
  const phone = phonePayload(values.phone)
  return {
    perfilId: USER_PROFILE_IDS[role],
    nomeCompleto: values.name.trim(),
    email: values.email.trim(),
    ativo: values.status === "active",
    ...(phone && { telefone: phone }),
  }
}

export function toUpdateUserPayload(user: User, values: UserFormValues): UpdateUserPayload | null {
  const role = toUserRole(values.profile)
  if (!role) return null

  const payload: UpdateUserPayload = {}
  const name = values.name.trim()
  const phone = phonePayload(values.phone) || null
  const currentPhone = user.phone ? formatPhone(user.phone) : null
  const active = values.status === "active"

  if (name !== user.name.trim()) payload.nomeCompleto = name
  if (role !== user.role) payload.perfilId = USER_PROFILE_IDS[role]
  if (phone !== currentPhone) payload.telefone = phone
  if (active !== user.active) payload.ativo = active
  return payload
}
