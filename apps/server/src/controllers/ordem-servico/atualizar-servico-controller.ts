import { z } from "zod";
import type { Request, Response } from "express";
import { atualizarServicoUseCase } from "../../app/use-cases/ordem-servico/atualizar-servico-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams, schemaDinheiro } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaItemParams = schemaIdParams.extend({
    itemId: z.uuid(),
});

const schemaAtualizarServicoBody = z
    .object({
        descricao: z.string().trim().max(1000).nullish(),
        valorUni: schemaDinheiro.optional(),
        quantidade: z.number().int().positive().max(1000).optional(),
    })
    .refine((body) => Object.keys(body).length > 0, {
        message: "Informe ao menos um campo para atualizar.",
    });

export async function atualizarServicoController(request: Request, response: Response) {
    try {
        const { id, itemId } = schemaItemParams.parse(request.params);
        const dados = schemaAtualizarServicoBody.parse(request.body);
        const data = await atualizarServicoUseCase({ id, itemId, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
