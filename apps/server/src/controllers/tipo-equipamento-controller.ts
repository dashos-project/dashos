import { z } from "zod";
import type { Request, Response } from "express";
import {
    criarTipoEquipamentoUseCase,
    listarTiposEquipamentoUseCase,
} from "../app/use-cases/tipo-equipamento-usecase.js";
import { TipoEquipamentoJaExisteError } from "../app/errors/equipamento-erros.js";

const schemaCriarBody = z.object({
    descricao: z.string().trim().min(2).max(100),
});

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
});

export async function criarTipoEquipamentoController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarTipoEquipamentoUseCase(dados);
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof TipoEquipamentoJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarTiposEquipamentoController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarTiposEquipamentoUseCase(filtros);
    return response.status(200).send(data);
}
