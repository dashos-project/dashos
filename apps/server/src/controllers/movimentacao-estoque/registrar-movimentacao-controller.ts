import { z } from "zod";
import type { Request, Response } from "express";
import { registrarMovimentacaoUseCase } from "../../app/use-cases/movimentacao-estoque/registrar-movimentacao-usecase.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaDinheiro, usuarioDaRequisicao } from "./shared/schemas.js";

const TOLERANCIA_RELOGIO_MS = 5 * 60 * 1000;

// informe exatamente um entre pecaId e produtoId
const schemaRegistrarBody = z
    .object({
        tipoMovimentacaoId: z.number().int().positive(),
        pecaId: z.uuid().optional(),
        produtoId: z.uuid().optional(),
        quantidade: z.number().int().positive().max(100_000),
        custoUnitario: schemaDinheiro.optional(),
        atualizarPrecoCusto: z.boolean().optional(),
        fornecedorId: z.uuid().nullish(),
        obs: z.string().trim().max(1000).nullish(),
        // data do fato (pode ser retroativa); a tolerância cobre a diferença de relógio entre cliente e servidor
        dtMovimentacao: z.coerce.date()
            .refine((data) => data.getTime() <= Date.now() + TOLERANCIA_RELOGIO_MS, { message: "A data da movimentação não pode ser futura." })
            .optional(),
    })
    .refine((body) => Boolean(body.pecaId) !== Boolean(body.produtoId), {
        message: "Informe exatamente um item: pecaId ou produtoId.",
        path: ["pecaId"],
    });

export async function registrarMovimentacaoController(request: Request, response: Response) {
    try {
        const { pecaId, produtoId, ...dados } = schemaRegistrarBody.parse(request.body);
        const item = pecaId
            ? { tipoItem: "peca" as const, id: pecaId }
            : { tipoItem: "produto" as const, id: produtoId! };
        const data = await registrarMovimentacaoUseCase({ usuarioId: usuarioDaRequisicao(request), item, ...dados });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}