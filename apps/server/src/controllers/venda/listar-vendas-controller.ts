import { z } from "zod";
import type { Request, Response } from "express";
import { listarVendasUseCase, ORDENS_VENDA } from "../../app/use-cases/venda/listar-vendas-usecase.js";

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    status: z.enum(["aberta", "finalizada", "cancelada"]).optional(),
    tipo: z.enum(["A", "O"]).optional(),
    clienteId: z.uuid().optional(),
    osId: z.uuid().optional(),
    usuarioId: z.uuid().optional(),
    dataInicio: z.coerce.date().optional(),
    dataFim: z.coerce.date().optional(),
    ordem: z.enum(ORDENS_VENDA).default("data_desc"),
});

export async function listarVendasController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarVendasUseCase(filtros);
    return response.status(200).send(data);
}
