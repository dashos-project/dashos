import { z } from "zod";
import type { Request, Response } from "express";
import { atualizarDiagnosticoUseCase } from "../../app/use-cases/ordem-servico/atualizar-diagnostico-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaDiagnosticoBody = z
    .object({
        laudoTecnico: z.string().trim().max(10000).nullish(),
        observacoesTecnicas: z.string().trim().max(10000).nullish(),
        // só OS com orçamento: novo prazo combinado para a entrega do serviço após o diagnóstico
        prazoAcordado: z.coerce.date().nullish(),
    })
    .refine((body) => body.laudoTecnico !== undefined || body.observacoesTecnicas !== undefined || body.prazoAcordado !== undefined, {
        message: "Informe laudoTecnico, observacoesTecnicas e/ou prazoAcordado.",
    });

export async function atualizarDiagnosticoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaDiagnosticoBody.parse(request.body);
        const data = await atualizarDiagnosticoUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
