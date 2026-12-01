import { z } from "zod";
import type { Request, Response } from "express";
import { removerPecaUseCase } from "../../app/use-cases/ordem-servico/remover-peca-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaLinhaParams = schemaIdParams.extend({
    linhaId: z.uuid(),
});

export async function removerPecaController(request: Request, response: Response) {
    try {
        const { id, linhaId } = schemaLinhaParams.parse(request.params);
        const data = await removerPecaUseCase({ id, linhaId, usuarioId: usuarioDaRequisicao(request) });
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
