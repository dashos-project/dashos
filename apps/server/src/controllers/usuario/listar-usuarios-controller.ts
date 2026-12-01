import { z } from "zod";
import type { Request, Response } from "express";
import { listarUsuariosUseCase } from "../../app/use-cases/usuario/listar-usuarios-usecase.js";

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    ativo: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    perfilId: z.coerce.number().int().positive().optional(),
});

export async function listarUsuariosController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarUsuariosUseCase(filtros);
    return response.status(200).send(data);
}
