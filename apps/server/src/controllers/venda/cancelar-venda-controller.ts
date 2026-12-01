import { z } from "zod";
import type { Request, Response } from "express";
import { cancelarVendaUseCase } from "../../app/use-cases/venda/cancelar-venda-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaIdParams, usuarioDaRequisicao } from "./shared/schemas.js";

const schemaCancelarVendaBody = z.object({
    motivo: z.string().trim().min(3, "Informe o motivo do cancelamento.").max(1000),
});

export async function cancelarVendaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { motivo } = schemaCancelarVendaBody.parse(request.body);
        const data = await cancelarVendaUseCase({ id, usuarioId: usuarioDaRequisicao(request), motivo });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof VendaError || error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
