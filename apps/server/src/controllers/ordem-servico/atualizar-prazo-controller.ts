import { z } from "zod";
import type { Request, Response } from "express";
import { atualizarPrazoUseCase } from "../../app/use-cases/ordem-servico/atualizar-prazo-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaPrazoBody = z.object({
    prazoAcordado: z.coerce.date().nullable(),
});

export async function atualizarPrazoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { prazoAcordado } = schemaPrazoBody.parse(request.body);
        const data = await atualizarPrazoUseCase({ id, usuarioId: usuarioDaRequisicao(request), prazoAcordado });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
