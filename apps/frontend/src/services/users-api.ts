import { z } from "zod"
import type { User, UserRole } from "../types/user"
import { getAllPages, patchResource, postResource } from "./http/api-client"

export interface CreateUserPayload {
  perfilId: number
  nomeCompleto: string
  email: string
  telefone?: string
  ativo: boolean
}

// e-mail e senha não são editáveis pela API (PATCH /usuarios/:id)
export interface UpdateUserPayload {
  perfilId?: number
  nomeCompleto?: string
  telefone?: string | null
  ativo?: boolean
}

// ids de tb_perfil; a API não expõe uma rota para listar os perfis
export const USER_PROFILE_IDS = {
  Administrador: 1,
  Técnico: 2,
} as const satisfies Record<UserRole, number>

function roleFromProfileId(profileId: number): UserRole | null {
  if (profileId === USER_PROFILE_IDS.Administrador) return "Administrador"
  if (profileId === USER_PROFILE_IDS.Técnico) return "Técnico"
  return null
}

const optionalText = z.string().nullish().transform((value) => value?.trim() || null)

const userSchema = z
  .object({
    id: z.string(),
    perfilId: z.number().int(),
    nomeCompleto: z.string(),
    email: z.string(),
    telefone: optionalText,
    ativo: z.boolean(),
    perfil: z.object({ nome: z.string() }),
  })
  .transform((user): User => ({
    id: user.id,
    name: user.nomeCompleto,
    role: roleFromProfileId(user.perfilId),
    profileName: user.perfil.nome,
    phone: user.telefone,
    email: user.email,
    active: user.ativo,
  }))

// o sign-up não devolve o nome do perfil; versões da API sem `ativo` criam o usuário ativo (padrão de tb_usuario)
const signUpSchema = z
  .object({
    usuario: z.object({
      id: z.string(),
      perfilId: z.number().int(),
      nomeCompleto: z.string(),
      email: z.string(),
      telefone: optionalText,
      ativo: z.boolean().optional(),
    }),
    senhaTemporaria: z.string().min(1),
  })
  .transform(({ usuario, senhaTemporaria }) => {
    const role = roleFromProfileId(usuario.perfilId)
    const user: User = {
      id: usuario.id,
      name: usuario.nomeCompleto,
      role,
      profileName: role ?? "",
      phone: usuario.telefone,
      email: usuario.email,
      active: usuario.ativo ?? true,
    }
    return { user, temporaryPassword: senhaTemporaria }
  })

export function listUsers(signal?: AbortSignal) {
  return getAllPages("/usuarios", userSchema, signal)
}

export function createUser(payload: CreateUserPayload) {
  return postResource("/sign-up", payload, signUpSchema)
}

const userResponseSchema = z.object({ usuario: userSchema }).transform(({ usuario }) => usuario)

export function updateUser(id: string, payload: UpdateUserPayload) {
  return patchResource(`/usuarios/${id}`, payload, userResponseSchema)
}
