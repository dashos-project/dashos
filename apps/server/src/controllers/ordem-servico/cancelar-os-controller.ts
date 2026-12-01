import { z } from "zod";
import type { Request, Response } from "express";
import { cancelarOsUseCase } from "../../app/use-cases/ordem-servico/cancelar-os-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { schemaDinheiro, schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

const schemaCancelarOsBody = z.object({
    motivo: z.string().trim().min(3, "Informe o motivo do cancelamento.").max(1000),
    // apuração exigida quando a OS já recebeu pagamentos (cancelamento após a recusa de uma proposta)
    apuracao: z.object({
        valorRetido: schemaDinheiro,
        justificativa: z.string().trim().min(3, "Justifique o valor apurado.").max(2000),
    }).optional(),
});

export async function cancelarOsController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { motivo, apuracao } = schemaCancelarOsBody.parse(request.body);
        const data = await cancelarOsUseCase({
            id,
            usuarioId: usuarioDaRequisicao(request),
            perfilNome: request.perfilNome,
            motivo,
            apuracao,
        });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
