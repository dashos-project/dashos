import { z } from "zod";
import type { Request, Response } from "express";
import { atualizarOsUseCase } from "../../app/use-cases/ordem-servico/atualizar-os-usecase.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { ClienteNaoEncontradoError } from "../../app/errors/cliente-errors.js";
import { EquipamentoNaoEncontradoError } from "../../app/errors/equipamento-erros.js";
import { schemaIdParams } from "./shared/schemas.js";
import { usuarioDaRequisicao } from "./shared/requisicao.js";

// mesmas restrições de campo da criação da OS; campos ausentes não são alterados
const schemaAtualizarOsBody = z.object({
    clienteId: z.uuid().optional(),
    equipamentoId: z.uuid().optional(),
    problema: z.string().trim().min(3, "Descreva o problema relatado (mín. 3 caracteres).").max(5000).optional(),
    acessorios: z.string().trim().max(500).nullish(),
    observacoes: z.string().trim().max(5000).nullish(),
});

export async function atualizarOsController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaAtualizarOsBody.parse(request.body);
        const data = await atualizarOsUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof OrdemServicoError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof ClienteNaoEncontradoError || error instanceof EquipamentoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}
