import { z } from "zod";
import type { Request, Response } from "express";
import { registrarReembolsoUseCase } from "../../app/use-cases/ordem-servico/registrar-reembolso-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaDinheiro, schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaRegistrarReembolsoBody = z.object({
    formaPagamentoId: z.number().int().positive(),
    valor: schemaDinheiro.refine((v) => v > 0, { message: "Informe um valor maior que zero." }),
    motivo: z.string().trim().min(3, "Informe o motivo do reembolso.").max(1000),
});

export async function registrarReembolsoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaRegistrarReembolsoBody.parse(request.body);
        const data = await registrarReembolsoUseCase({
            id,
            usuarioId: usuarioDaRequisicao(request),
            perfilNome: request.perfilNome,
            ...dados,
        });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
