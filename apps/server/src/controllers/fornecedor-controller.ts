import { z } from "zod";
import type { Request, Response } from "express";
import {
    criarFornecedorUseCase,
    listarFornecedoresUseCase,
    buscarFornecedorUseCase,
    atualizarFornecedorUseCase,
    excluirFornecedorUseCase,
} from "../app/use-cases/fornecedor-usecase.js";
import {
    FornecedorJaExisteError,
    FornecedorNaoEncontradoError,
    FornecedorEmUsoError,
} from "../app/errors/fornecedor-errors.js";
import { somenteDigitos, tipoDoDocumento } from "../lib/utils/documento.js";

// --- schemas compartilhados ---
const schemaIdParams = z.object({
    id: z.uuid(),
});

// aceita com ou sem máscara; o que chega no use case são só dígitos
const schemaCnpj = z
    .string()
    .transform(somenteDigitos)
    .refine((digitos) => tipoDoDocumento(digitos) === "J", "CNPJ inválido.");

const schemaCamposFornecedor = z.object({
    nomeFantasia: z.string().trim().min(2, "O nome fantasia deve ter ao menos 2 caracteres.").max(150),
    cnpj: schemaCnpj.nullish(),
    telefone: z.string().trim().max(20).nullish(),
    email: z.email().max(180).nullish(),
    contatoResponsavel: z.string().trim().max(120).nullish(),
    observacoes: z.string().nullish(),
    logradouro: z.string().trim().max(150).nullish(),
    numero: z.string().trim().max(20).nullish(),
    complemento: z.string().trim().max(100).nullish(),
    bairro: z.string().trim().max(100).nullish(),
    cidade: z.string().trim().max(100).nullish(),
    estado: z.string().trim().max(50).nullish(),
    cep: z.string().trim().max(10).nullish(),
});

const schemaCriarBody = schemaCamposFornecedor;

const schemaAtualizarBody = schemaCamposFornecedor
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

export async function criarFornecedorController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarFornecedorUseCase(dados);
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof FornecedorJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarFornecedoresController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarFornecedoresUseCase(filtros);
    return response.status(200).send(data);
}

export async function buscarFornecedorController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarFornecedorUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof FornecedorNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}

export async function atualizarFornecedorController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarFornecedorUseCase({ id, ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof FornecedorNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof FornecedorJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function excluirFornecedorController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await excluirFornecedorUseCase({ id });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof FornecedorNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof FornecedorEmUsoError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}
