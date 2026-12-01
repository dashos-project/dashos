import type { Request, Response } from "express";
import { iniciarExecucaoUseCase } from "../../app/use-cases/ordem-servico/iniciar-execucao-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

export async function iniciarExecucaoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await iniciarExecucaoUseCase({ id, usuarioId: usuarioDaRequisicao(request) });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
