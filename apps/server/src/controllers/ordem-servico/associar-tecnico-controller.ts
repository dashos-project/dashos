import { z } from "zod";
import type { Request, Response } from "express";
import { associarTecnicoUseCase } from "../../app/use-cases/ordem-servico/associar-tecnico-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaAssociarTecnicoBody = z.object({
    tecnicoId: z.uuid(),
});

export async function associarTecnicoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { tecnicoId } = schemaAssociarTecnicoBody.parse(request.body);
        const data = await associarTecnicoUseCase({ id, usuarioId: usuarioDaRequisicao(request), tecnicoId });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
