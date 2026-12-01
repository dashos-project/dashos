import type { Request, Response } from "express";
import { buscarOsUseCase } from "../../app/use-cases/ordem-servico/buscar-os-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";

export async function buscarOsController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarOsUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
