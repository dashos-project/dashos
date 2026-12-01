import { z } from "zod";
import type { Request } from "express";
import { UsuarioNaoAutenticadoError } from "../../../app/errors/venda-errors.js";

// --- schemas compartilhados entre os controllers de venda ---
export const schemaIdParams = z.object({
    id: z.uuid(),
});

// valor monetário em reais com no máximo 2 casas decimais
export const schemaDinheiro = z
    .number()
    .nonnegative()
    .max(9_999_999_999.99)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, { message: "Use no máximo 2 casas decimais." });

export const schemaProdutoEntrada = z.object({
    produtoId: z.uuid(),
    quantidade: z.number().int().positive().max(100_000),
    valorUnitario: schemaDinheiro.optional(),
});

// id do usuário logado (preenchido pelo middleware verificarAutenticacao)
export function usuarioDaRequisicao(request: Request): string {
    if (!request.userId) throw new UsuarioNaoAutenticadoError();
    return request.userId;
}

// registro de pagamento (venda avulsa, venda da OS, tela da OS e sinal na criação da OS):
// uma ou mais formas gravadas juntas; a chave evita duplicar o registro em reenvios
export const schemaLinhaPagamento = z.object({
    formaPagamentoId: z.number().int().positive(),
    valor: schemaDinheiro.refine((v) => v > 0, { message: "O valor deve ser maior que zero." }),
    parcelas: z.number().int().min(1).max(48).default(1),
    valorRecebido: schemaDinheiro.optional(),
});

export const schemaChaveIdempotencia = z.string().trim().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/);

export const schemaRegistrarPagamentoBody = z.object({
    pagamentos: z.array(schemaLinhaPagamento).min(1, "Informe ao menos uma forma de pagamento.").max(10),
    chaveIdempotencia: schemaChaveIdempotencia.optional(),
});
