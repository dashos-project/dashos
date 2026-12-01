import type { Request, Response } from "express";
import { buscarUsuarioUseCase } from "../../app/use-cases/usuario/buscar-usuario-usecase.js";
import { UsuarioError } from "../../app/errors/usuario-errors.js";
import { schemaIdParams } from "./shared/schemas.js";

export async function buscarUsuarioController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarUsuarioUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof UsuarioError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
