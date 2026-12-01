import { z } from "zod"
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./login-form-schema"

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual."),
    newPassword: z.string()
      .min(1, "Informe a nova senha.")
      .min(PASSWORD_MIN_LENGTH, `Use ao menos ${PASSWORD_MIN_LENGTH} caracteres.`)
      .max(PASSWORD_MAX_LENGTH, `Use no máximo ${PASSWORD_MAX_LENGTH} caracteres.`),
    confirmPassword: z.string().min(1, "Confirme a nova senha."),
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: "A nova senha deve ser diferente da senha atual.",
    path: ["newPassword"],
  })
  .refine((values) => values.confirmPassword === values.newPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  })

export type ChangePasswordFormField = keyof z.input<typeof changePasswordFormSchema>
export type ChangePasswordFormValues = Record<ChangePasswordFormField, string>

export const emptyChangePasswordForm: ChangePasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
}

export const changePasswordApiFields = {
  senhaAtual: "currentPassword",
  novaSenha: "newPassword",
} as const satisfies Record<string, ChangePasswordFormField>
