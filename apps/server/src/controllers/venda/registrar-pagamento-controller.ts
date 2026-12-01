import type { Request, Response } from "express";
import { registrarPagamentoUseCase } from "../../app/use-cases/venda/registrar-pagamento-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams, schemaRegistrarPagamentoBody, usuarioDaRequisicao } from "./shared/schemas.js";

export async function registrarPagamentoVendaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaRegistrarPagamentoBody.parse(request.body);
        const data = await registrarPagamentoUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(201).send(data);
    } catch (error) {
        // venda de OS: as regras da OS (etapa que aceita pagamento, OS ativa) também se aplicam
        if (error instanceof VendaError || error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
