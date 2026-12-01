import { z } from "zod";
import type { Request, Response } from "express";
import { removerProdutoUseCase } from "../../app/use-cases/venda/remover-produto-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams, usuarioDaRequisicao } from "./shared/schemas.js";

const schemaLinhaParams = schemaIdParams.extend({
    linhaId: z.uuid(),
});

export async function removerProdutoController(request: Request, response: Response) {
    try {
        const { id, linhaId } = schemaLinhaParams.parse(request.params);
        const data = await removerProdutoUseCase({ id, linhaId, usuarioId: usuarioDaRequisicao(request) });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof VendaError || error instanceof OrdemServicoError || error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
