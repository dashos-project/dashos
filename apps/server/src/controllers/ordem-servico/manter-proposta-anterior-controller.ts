import { z } from "zod";
import type { Request, Response } from "express";
import { manterPropostaAnteriorUseCase } from "../../app/use-cases/ordem-servico/manter-proposta-anterior-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { corpoOpcional, usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaManterPropostaAnteriorBody = z.object({
    observacao: z.string().trim().max(1000).optional(),
});

export async function manterPropostaAnteriorController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { observacao } = schemaManterPropostaAnteriorBody.parse(corpoOpcional(request));
        const data = await manterPropostaAnteriorUseCase({
            id,
            usuarioId: usuarioDaRequisicao(request),
            perfilNome: request.perfilNome,
            observacao,
        });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError || error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
