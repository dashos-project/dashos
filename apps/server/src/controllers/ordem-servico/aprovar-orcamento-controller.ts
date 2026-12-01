import { z } from "zod";
import type { Request, Response } from "express";
import { aprovarOrcamentoUseCase } from "../../app/use-cases/ordem-servico/aprovar-orcamento-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao, corpoOpcional } from "./shared/requisicao.js";

const schemaAprovarOrcamentoBody = z.object({
    observacao: z.string().trim().max(1000).nullish(),
});

export async function aprovarOrcamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { observacao } = schemaAprovarOrcamentoBody.parse(corpoOpcional(request));
        const data = await aprovarOrcamentoUseCase({ id, usuarioId: usuarioDaRequisicao(request), observacao });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
