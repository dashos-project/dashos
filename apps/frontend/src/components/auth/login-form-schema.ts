import { z } from "zod"

export const PASSWORD_MIN_LENGTH = 6
export const PASSWORD_MAX_LENGTH = 72

export const loginFormSchema = z.object({
  email: z.string().trim().min(1, "Informe o e-mail.").pipe(z.email("Informe um e-mail válido, como nome@exemplo.com.")),
  password: z.string().min(1, "Informe a senha.").min(PASSWORD_MIN_LENGTH, `A senha tem ao menos ${PASSWORD_MIN_LENGTH} caracteres.`),
})

export type LoginFormField = keyof z.input<typeof loginFormSchema>
export type LoginFormValues = Record<LoginFormField, string>

export const emptyLoginForm: LoginFormValues = {
  email: "",
  password: "",
}
