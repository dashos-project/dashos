import { z } from "zod";
import type { Request, Response } from "express";
import { adicionarPecaUseCase } from "../../app/use-cases/ordem-servico/adicionar-peca-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { PecaInativaError, PecaNaoEncontradaError } from "../../app/errors/peca-errors.js";
import { schemaIdParams, schemaDinheiro } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaAdicionarPecaBody = z.object({
    pecaId: z.uuid(),
    quantidade: z.number().int().positive().max(1000),
    // false: a peça entra na OS sem cobrança (não altera o valor)
    cobrar: z.boolean().default(true),
    valorUnitario: schemaDinheiro.optional(),
    // obrigatória quando o valor cobrado é informado manualmente (validada no caso de uso)
    justificativa: z.string().trim().max(1000).nullish(),
    // peça sem cobrança que muda o escopo já acordado e exige nova aprovação (ignorado antes da aprovação)
    exigeAprovacao: z.boolean().optional(),
});

export async function adicionarPecaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaAdicionarPecaBody.parse(request.body);
        const data = await adicionarPecaUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof PecaNaoEncontradaError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof PecaInativaError) {
            return response.status(422).send({ message: error.message });
        }
        throw error;
    }
}
