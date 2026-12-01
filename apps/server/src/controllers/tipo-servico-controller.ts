import { z } from "zod";
import type { Request, Response } from "express";
import {
    criarTipoServicoUseCase,
    listarTiposServicoUseCase,
    buscarTipoServicoUseCase,
    atualizarTipoServicoUseCase,
    excluirTipoServicoUseCase,
} from "../app/use-cases/tipo-servico-usecase.js";
import {
    TipoServicoJaExisteError,
    TipoServicoNaoEncontradoError,
    TipoServicoEmUsoError,
} from "../app/errors/tipo-servico-errors.js";

// --- schemas compartilhados ---
const schemaIdParams = z.object({
    id: z.coerce.number().int().positive(),
});

const schemaCamposTipoServico = z.object({
    nome: z.string().min(3, "O nome deve ter ao menos 3 caracteres.").max(120),
    descricao: z.string().trim().min(1, "Informe a descrição do serviço.").max(1000, "Use no máximo 1000 caracteres."),
    precoBase: z.number().nonnegative().max(9_999_999_999.99).nullish(),
    prazoEstimadoHoras: z.number().int().positive().nullish(),
    garantiaDias: z.number().int().nonnegative().nullish(),
});

const schemaCriarBody = schemaCamposTipoServico;

const schemaAtualizarBody = schemaCamposTipoServico
    .partial()                          // todos os campos viram opcionais
    .extend({ ativo: z.boolean().optional() })
    .refine((body) => Object.keys(body).length > 0, {
        message: "Informe ao menos um campo para atualizar.",
    });

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    ativo: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
});

export async function criarTipoServicoController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarTipoServicoUseCase(dados);
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof TipoServicoJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarTiposServicoController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarTiposServicoUseCase(filtros);
    return response.status(200).send(data);
}

export async function buscarTipoServicoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarTipoServicoUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof TipoServicoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}

export async function atualizarTipoServicoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarTipoServicoUseCase({ id, ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof TipoServicoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof TipoServicoJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function excluirTipoServicoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await excluirTipoServicoUseCase({ id });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof TipoServicoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof TipoServicoEmUsoError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}