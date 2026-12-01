import type { Request, Response } from "express";
import { buscarVendaUseCase } from "../../app/use-cases/venda/buscar-venda-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { schemaIdParams } from "./shared/schemas.js";

export async function buscarVendaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarVendaUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof VendaError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
