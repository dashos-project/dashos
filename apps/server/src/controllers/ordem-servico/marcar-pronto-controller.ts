import { z } from "zod";
import type { Request, Response } from "express";
import { marcarProntoUseCase } from "../../app/use-cases/ordem-servico/marcar-pronto-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao, corpoOpcional } from "./shared/requisicao.js";

const schemaMarcarProntoBody = z.object({
    prazoRetirada: z.coerce.date().nullish(),
});

export async function marcarProntoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { prazoRetirada } = schemaMarcarProntoBody.parse(corpoOpcional(request));
        const data = await marcarProntoUseCase({ id, usuarioId: usuarioDaRequisicao(request), prazoRetirada });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError || error instanceof VendaError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
