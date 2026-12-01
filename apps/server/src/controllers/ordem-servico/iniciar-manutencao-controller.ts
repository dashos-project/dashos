import { z } from "zod";
import type { Request, Response } from "express";
import { iniciarManutencaoUseCase } from "../../app/use-cases/ordem-servico/iniciar-manutencao-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao, corpoOpcional } from "./shared/requisicao.js";

// tecnicoId é opcional: se vier, associa o técnico na mesma operação
const schemaIniciarManutencaoBody = z.object({
    tecnicoId: z.uuid().optional(),
});

export async function iniciarManutencaoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { tecnicoId } = schemaIniciarManutencaoBody.parse(corpoOpcional(request));
        const data = await iniciarManutencaoUseCase({ id, usuarioId: usuarioDaRequisicao(request), tecnicoId });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
