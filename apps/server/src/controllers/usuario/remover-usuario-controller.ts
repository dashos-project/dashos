import type { Request, Response } from "express";
import { removerUsuarioUseCase } from "../../app/use-cases/usuario/remover-usuario-usecase.js";
import { UsuarioError } from "../../app/errors/usuario-errors.js";
import { schemaIdParams, usuarioDaRequisicao } from "./shared/schemas.js";

export async function removerUsuarioController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await removerUsuarioUseCase({ id, usuarioLogadoId: usuarioDaRequisicao(request) });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof UsuarioError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
