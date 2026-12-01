import type { Request, Response } from "express";
import { buscarMovimentacaoUseCase } from "../../app/use-cases/movimentacao-estoque/buscar-movimentacao-usecase.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams } from "./shared/schemas.js";

export async function buscarMovimentacaoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarMovimentacaoUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
