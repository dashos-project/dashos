import type { Request, Response } from "express";
import { confirmarPagamentoUseCase } from "../../app/use-cases/ordem-servico/confirmar-pagamento-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

export async function confirmarPagamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await confirmarPagamentoUseCase({ id, usuarioId: usuarioDaRequisicao(request) });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
