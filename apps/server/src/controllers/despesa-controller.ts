import { z } from "zod";
import type { Request, Response } from "express";
import {
    buscarDespesaUseCase,
    criarDespesaUseCase,
    excluirDespesaUseCase,
    listarDespesasUseCase,
    atualizarDespesaUseCase,
} from "../app/use-cases/despesa-usecase.js";
import {
    DespesaNaoEncontradaError,
    FormaPagamentoInvalidaError,
    UsuarioNaoAutenticadoError,
} from "../app/errors/despesa-errors.js";

const schemaIdParams = z.object({
    id: z.uuid(),
});

const schemaDinheiro = z
    .number()
    .nonnegative()
    .max(9_999_999_999.99)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
        message: "Use no máximo 2 casas decimais.",
    });

const schemaCriarBody = z.object({
    categoria: z.string().trim().min(2).max(80),
    descricao: z.string().trim().min(3).max(255),
    valor: schemaDinheiro.refine((v) => v > 0, {
        message: "O valor deve ser maior que zero.",
    }),
    formaPagamentoId: z.number().int().positive(),
    dataDespesa: z.coerce.date().optional(),
    documento: z.string().trim().max(100).nullish(),
    observacoes: z.string().trim().max(2000).nullish(),
});

const schemaAtualizarBody = schemaCriarBody
    .partial()
    .refine((body) => Object.keys(body).length > 0, {
        message: "Informe ao menos um campo para atualizar.",
    });

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    categoria: z.string().trim().min(1).optional(),
    formaPagamentoId: z.coerce.number().int().positive().optional(),
    dataInicio: z.coerce.date().optional(),
    dataFim: z.coerce.date().optional(),
});

function usuarioDaRequisicao(request: Request): string {
    if (!request.userId) throw new UsuarioNaoAutenticadoError();
    return request.userId;
}

export async function criarDespesaController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarDespesaUseCase({
            usuarioId: usuarioDaRequisicao(request),
            ...dados,
        });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof FormaPagamentoInvalidaError) {
            return response.status(422).send({ message: error.message });
        }
        if (error instanceof UsuarioNaoAutenticadoError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarDespesasController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarDespesasUseCase(filtros);
    return response.status(200).send(data);
}

export async function buscarDespesaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarDespesaUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof DespesaNaoEncontradaError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}

export async function atualizarDespesaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarDespesaUseCase({ id, ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (
            error instanceof DespesaNaoEncontradaError ||
            error instanceof FormaPagamentoInvalidaError
        ) {
            return response.status(error instanceof DespesaNaoEncontradaError ? 404 : 422).send({
                message: error.message,
            });
        }
        throw error;
    }
}

export async function excluirDespesaController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await excluirDespesaUseCase({ id });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof DespesaNaoEncontradaError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}
