import { z } from "zod";
import type { Request } from "express";
import { UsuarioNaoEncontradoError } from "../../../app/errors/usuario-errors.js";

// --- schemas compartilhados entre os controllers de usuário ---
export const schemaIdParams = z.object({
    id: z.uuid(),
});

// bcrypt considera só os primeiros 72 bytes da senha
export const schemaNovaSenha = z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .max(72, "Password must be at most 72 characters long.");

// id do usuário logado (preenchido pelo middleware verificarAutenticacao)
export function usuarioDaRequisicao(request: Request): string {
    if (!request.userId) throw new UsuarioNaoEncontradoError();
    return request.userId;
}
