import type { Request, Response } from "express";
import { proximoCodigoOsUseCase } from "../../app/use-cases/ordem-servico/proximo-codigo-os-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";

export async function proximoCodigoOsController(_request: Request, response: Response) {
    try {
        const data = await proximoCodigoOsUseCase();
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
