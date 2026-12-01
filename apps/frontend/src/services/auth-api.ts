import { z } from "zod"
import { getResource, postPublic, sendCommand } from "./http/api-client"
import type { Session, SessionUser } from "./auth/session"

const signInSchema = z.object({
  usuario: z.object({ email: z.string() }),
  token: z.string().min(1),
  trocarSenha: z.boolean(),
})

const currentUserSchema = z
  .object({
    usuario: z.object({
      id: z.string(),
      nomeCompleto: z.string(),
      email: z.string(),
      perfilNome: z.string(),
    }),
  })
  .transform(({ usuario }): SessionUser => ({
    id: usuario.id,
    name: usuario.nomeCompleto,
    email: usuario.email,
    profileName: usuario.perfilNome,
  }))

export async function signIn(email: string, password: string): Promise<Session> {
  const { usuario, token, trocarSenha } = await postPublic("/sign-in", { email, senha: password }, signInSchema)
  if (trocarSenha) return { scope: "password-change", token, email: usuario.email }

  const user = await getResource("/usuario", currentUserSchema, { token })
  return { scope: "full", token, user }
}

export function changePassword(currentPassword: string, newPassword: string) {
  return sendCommand("patch", "/usuario/senha", { senhaAtual: currentPassword, novaSenha: newPassword })
}

export function signOut() {
  return sendCommand("post", "/logout")
}
