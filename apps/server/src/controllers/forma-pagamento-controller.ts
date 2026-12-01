import { z } from "zod";
import type { Request, Response } from "express";
import { listarFormasPagamentoUseCase } from "../app/use-cases/forma-pagamento-usecase.js";

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    ativo: z.enum(["true", "false"]).transform((valor) => valor === "true").optional(),
});

export async function listarFormasPagamentoController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarFormasPagamentoUseCase(filtros);
    return response.status(200).send(data);
}
