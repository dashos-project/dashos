import { z } from "zod";
import type { Request, Response } from "express";
import { listarTiposMovimentacaoUseCase } from "../../app/use-cases/movimentacao-estoque/listar-tipos-movimentacao-usecase.js";

const schemaListarTiposQuery = z.object({
    manuais: z.enum(["true", "false"]).transform((v) => v === "true").default(false),
});

export async function listarTiposMovimentacaoController(request: Request, response: Response) {
    const { manuais } = schemaListarTiposQuery.parse(request.query);
    const data = await listarTiposMovimentacaoUseCase({ apenasManuais: manuais });
    return response.status(200).send(data);
}
