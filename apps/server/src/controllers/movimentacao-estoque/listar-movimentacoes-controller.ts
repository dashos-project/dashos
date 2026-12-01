import { z } from "zod";
import type { Request, Response } from "express";
import { listarMovimentacoesUseCase } from "../../app/use-cases/movimentacao-estoque/listar-movimentacoes-usecase.js";

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).max(150).optional(),
    sentido: z.enum(["E", "S"]).optional(),
    // um ou mais ids separados por vírgula (ex.: os dois tipos de ajuste)
    tipoMovimentacaoId: z
        .string()
        .transform((valor) => valor.split(",").map((parte) => parte.trim()).filter(Boolean).map(Number))
        .pipe(z.array(z.number().int().positive()).min(1).max(50))
        .optional(),
    tipoItem: z.enum(["peca", "produto"]).optional(),
    pecaId: z.uuid().optional(),
    produtoId: z.uuid().optional(),
    fornecedorId: z.uuid().optional(),
    usuarioId: z.uuid().optional(),
    osId: z.uuid().optional(),
    vendaId: z.uuid().optional(),
    dataInicio: z.coerce.date().optional(),
    dataFim: z.coerce.date().optional(),
    ordem: z.enum(["data_desc", "data_asc"]).default("data_desc"),
});

export async function listarMovimentacoesController(request: Request, response: Response) {
    const { tipoMovimentacaoId, ...filtros } = schemaListarQuery.parse(request.query);
    const data = await listarMovimentacoesUseCase({ ...filtros, tiposMovimentacaoIds: tipoMovimentacaoId });
    return response.status(200).send(data);
}
