import { z } from "zod";
import type { Request, Response } from "express";
import { removerServicoUseCase } from "../../app/use-cases/ordem-servico/remover-servico-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaItemParams = schemaIdParams.extend({
    itemId: z.uuid(),
});

export async function removerServicoController(request: Request, response: Response) {
    try {
        const { id, itemId } = schemaItemParams.parse(request.params);
        const data = await removerServicoUseCase({ id, itemId, usuarioId: usuarioDaRequisicao(request) });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
