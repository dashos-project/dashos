import { z } from "zod";
import type { Request, Response } from "express";
import { aplicarDescontoUseCase } from "../../app/use-cases/venda/aplicar-desconto-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaDinheiro, schemaIdParams } from "./shared/schemas.js";

const schemaAplicarDescontoBody = z.object({
    descontoTotal: schemaDinheiro,
});

export async function aplicarDescontoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { descontoTotal } = schemaAplicarDescontoBody.parse(request.body);
        const data = await aplicarDescontoUseCase({ id, descontoTotal });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof VendaError || error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
