import type { Request, Response } from "express";
import { adicionarServicoUseCase } from "../../app/use-cases/ordem-servico/adicionar-servico-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { TipoServicoNaoEncontradoError } from "../../app/errors/tipo-servico-errors.js";
import { schemaIdParams, schemaServicoEntrada } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

export async function adicionarServicoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaServicoEntrada.parse(request.body);
        const data = await adicionarServicoUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof TipoServicoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}
