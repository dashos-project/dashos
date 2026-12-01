import { z } from "zod";
import type { Request, Response } from "express";
import { enviarPropostaUseCase } from "../../app/use-cases/ordem-servico/enviar-proposta-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao, corpoOpcional } from "./shared/requisicao.js";

const schemaEnviarPropostaBody = z.object({
    canal: z.enum(["whatsapp", "email", "sms"]).default("whatsapp"),
    // motivo da alteração: obrigatório ao enviar uma nova versão de um escopo já aprovado (validado no caso de uso)
    motivo: z.string().trim().max(1000).optional(),
});

export async function enviarPropostaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const { canal, motivo } = schemaEnviarPropostaBody.parse(corpoOpcional(request));
        const data = await enviarPropostaUseCase({
            id,
            usuarioId: usuarioDaRequisicao(request),
            perfilNome: request.perfilNome,
            canal,
            motivo,
        });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
