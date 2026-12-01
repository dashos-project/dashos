import type { Request, Response } from "express";
import { imprimirOsUseCase } from "../../app/use-cases/ordem-servico/imprimir-os-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";

export async function imprimirOsController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const html = await imprimirOsUseCase({ id });
        return response.status(200).type("text/html; charset=utf-8").send(html);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
