import { z } from "zod";
import type { Request } from "express";
import { UsuarioNaoAutenticadoError } from "../../../app/errors/movimentacao-estoque-errors.js";

// --- schemas compartilhados entre os controllers de movimentação ---
export const schemaIdParams = z.object({
    id: z.uuid(),
});

// valor monetário em reais com no máximo 2 casas decimais
export const schemaDinheiro = z
    .number()
    .nonnegative()
    .max(9_999_999_999.99)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, { message: "Use no máximo 2 casas decimais." });

// id do usuário logado (preenchido pelo middleware verificarAutenticacao)
export function usuarioDaRequisicao(request: Request): string {
    if (!request.userId) throw new UsuarioNaoAutenticadoError();
    return request.userId;
}
