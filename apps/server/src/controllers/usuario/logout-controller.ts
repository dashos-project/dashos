import type { Request, Response } from "express";
import { logoutUseCase } from "../../app/use-cases/usuario/logout-usecase.js";
import { UsuarioError } from "../../app/errors/usuario-errors.js";
import { usuarioDaRequisicao } from "./shared/schemas.js";

export async function logoutController(request: Request, response: Response) {
    try {
        await logoutUseCase({ userId: usuarioDaRequisicao(request) });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof UsuarioError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
