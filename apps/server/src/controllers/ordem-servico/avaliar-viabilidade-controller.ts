import { z } from "zod";
import type { Request, Response } from "express";
import { avaliarViabilidadeUseCase } from "../../app/use-cases/ordem-servico/avaliar-viabilidade-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaAvaliarViabilidadeBody = z.object({
    viavel: z.boolean(),
    justificativa: z.string().trim().min(3, "Justifique a avaliação técnica.").max(2000),
});

export async function avaliarViabilidadeController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaAvaliarViabilidadeBody.parse(request.body);
        const data = await avaliarViabilidadeUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
