import { z } from "zod";
import type { Request, Response } from "express";
import { listarOsUseCase } from "../../app/use-cases/ordem-servico/listar-os-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    statusOsId: z.coerce.number().int().positive().optional(),
    tipoOsId: z.coerce.number().int().positive().optional(),
    tecnicoId: z.uuid().optional(),
    clienteId: z.uuid().optional(),
    equipamentoId: z.uuid().optional(),
});

export async function listarOsController(request: Request, response: Response) {
    try {
        const filtros = schemaListarQuery.parse(request.query);
        const data = await listarOsUseCase(filtros);
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
