import type { Request, Response } from "express";
import { registrarPagamentoUseCase } from "../../app/use-cases/ordem-servico/registrar-pagamento-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { schemaRegistrarPagamentoBody } from "../venda/shared/schemas.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

export async function registrarPagamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaRegistrarPagamentoBody.parse(request.body);
        const data = await registrarPagamentoUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError || error instanceof VendaError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
