import { z } from "zod";
import type { Request, Response } from "express";
import {
    criarEquipamentoUseCase,
    listarEquipamentosUseCase,
    buscarEquipamentoUseCase,
    atualizarEquipamentoUseCase,
    excluirEquipamentoUseCase,
    proximaEtiquetaUseCase,
} from "../app/use-cases/equipamento-usecase.js";
import {
    EquipamentoNaoEncontradoError,
    EquipamentoSerieImeiJaExisteError,
    EquipamentoEmUsoError,
    EtiquetaEquipamentoEmUsoError,
    TipoEquipamentoNaoEncontradoError,
} from "../app/errors/equipamento-erros.js";
import { ClienteNaoEncontradoError } from "../app/errors/cliente-errors.js";
import { respostaRecursoDuplicado } from "../app/errors/conflito-de-campo.js";

// --- schemas compartilhados ---
const schemaIdParams = z.object({
    id: z.uuid(),
});

const schemaCamposEquipamento = z.object({
    tipoEquipId: z.number().int().positive(),
    nome: z.string().trim().max(120).nullish(),
    marca: z.string().trim().max(80).nullish(),
    modelo: z.string().trim().max(100).nullish(),
    cor: z.string().trim().max(40).nullish(),
    serieImei: z.string().trim().min(1).max(80).nullish(),
    // omitida na criação: a API atribui a próxima etiqueta da sequência (EQP-000001)
    // livre: a sugestão EQP-000001 é só uma recomendação; a unicidade é garantida no use case e no banco
    codigoEtiqueta: z
        .string()
        .trim()
        .toUpperCase()
        .max(40, "Use no máximo 40 caracteres.")
        // vazia equivale a omitida (a API atribui a próxima da sequência)
        .regex(/^(?:[A-Z0-9][A-Z0-9._/-]*)?$/, "Use letras, números, hífen, ponto, barra ou sublinhado, sem espaços.")
        .nullish(),
});

const schemaCriarBody = schemaCamposEquipamento.extend({
    clienteId: z.uuid(),
});

// clienteId fica de fora, o equipamento não muda de dono depois de criado
const schemaAtualizarBody = schemaCamposEquipamento
    .partial()
    .extend({ ativo: z.boolean().optional() })
    .refine((body) => Object.keys(body).length > 0, {
        message: "Informe ao menos um campo para atualizar.",
    });

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    ativo: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    clienteId: z.uuid().optional(),
    tipoEquipId: z.coerce.number().int().positive().optional(),
});

export async function criarEquipamentoController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarEquipamentoUseCase(dados);
        return response.status(201).send(data);
    } catch (error) {
        if (
            error instanceof ClienteNaoEncontradoError ||
            error instanceof TipoEquipamentoNaoEncontradoError
        ) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof EtiquetaEquipamentoEmUsoError) {
            return response.status(409).send(respostaRecursoDuplicado(error));
        }
        if (error instanceof EquipamentoSerieImeiJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarEquipamentosController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarEquipamentosUseCase(filtros);
    return response.status(200).send(data);
}

export async function buscarEquipamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarEquipamentoUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof EquipamentoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}

export async function atualizarEquipamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarEquipamentoUseCase({ id, ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (
            error instanceof EquipamentoNaoEncontradoError ||
            error instanceof TipoEquipamentoNaoEncontradoError
        ) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof EtiquetaEquipamentoEmUsoError) {
            return response.status(409).send(respostaRecursoDuplicado(error));
        }
        if (error instanceof EquipamentoSerieImeiJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function excluirEquipamentoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await excluirEquipamentoUseCase({ id });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof EquipamentoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof EquipamentoEmUsoError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function proximaEtiquetaController(_request: Request, response: Response) {
    const data = await proximaEtiquetaUseCase();
    return response.status(200).send(data);
}
