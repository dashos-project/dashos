import { z } from "zod";
import type { Request, Response } from "express";
import { recusarOrcamentoUseCase } from "../../app/use-cases/ordem-servico/recusar-orcamento-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaRecusarOrcamentoBody = z.object({
    motivo: z.string().trim().min(3, "Informe o motivo da recusa.").max(1000),
});

export async function recusarOrcamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { motivo } = schemaRecusarOrcamentoBody.parse(request.body);
        const data = await recusarOrcamentoUseCase({ id, usuarioId: usuarioDaRequisicao(request), motivo });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
