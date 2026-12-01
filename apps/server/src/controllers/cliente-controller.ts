import { z } from "zod";
import type { Request, Response } from "express";
import {
    criarClienteUseCase,
    listarClientesUseCase,
    buscarClienteUseCase,
    atualizarClienteUseCase,
    excluirClienteUseCase,
} from "../app/use-cases/cliente-usecase.js";
import {
    ClienteJaExisteError,
    ClienteNaoEncontradoError,
    ClienteEmUsoError,
    ClienteDocumentoIncompativelError,
} from "../app/errors/cliente-errors.js";
import { somenteDigitos, tipoDoDocumento } from "../lib/utils/documento.js";

// --- schemas compartilhados ---
const schemaIdParams = z.object({
    id: z.uuid(),
});

// aceita com ou sem máscara; o que chega no use case são só dígitos
const schemaCpfCnpj = z
    .string()
    .transform(somenteDigitos)
    .refine((digitos) => tipoDoDocumento(digitos) !== null, "CPF/CNPJ inválido.");

const schemaCamposCliente = z.object({
    nome: z.string().trim().min(2, "O nome deve ter ao menos 2 caracteres.").max(150),
    tipo: z.enum(["F", "J"], "O tipo deve ser F (pessoa física) ou J (pessoa jurídica)."),
    cpfCnpj: schemaCpfCnpj.nullish(),
    tel1: z.string().trim().max(20).nullish(),
    tel2: z.string().trim().max(20).nullish(),
    email: z.email().max(180).nullish(),
    obs: z.string().nullish(),
    logradouro: z.string().trim().max(150).nullish(),
    numero: z.string().trim().max(20).nullish(),
    complemento: z.string().trim().max(100).nullish(),
    bairro: z.string().trim().max(100).nullish(),
    cidade: z.string().trim().max(100).nullish(),
    estado: z.string().trim().max(50).nullish(),
    cep: z.string().trim().max(10).nullish(),
});

const schemaCriarBody = schemaCamposCliente;

const schemaAtualizarBody = schemaCamposCliente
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
    tipo: z.enum(["F", "J"]).optional(),
});

export async function criarClienteController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarClienteUseCase(dados);
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof ClienteJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        if (error instanceof ClienteDocumentoIncompativelError) {
            return response.status(400).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarClientesController(request: Request, response: Response) {
    const filtros = schemaListarQuery.parse(request.query);
    const data = await listarClientesUseCase(filtros);
    return response.status(200).send(data);
}

export async function buscarClienteController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarClienteUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof ClienteNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}

export async function atualizarClienteController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarClienteUseCase({ id, ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof ClienteNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ClienteJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        if (error instanceof ClienteDocumentoIncompativelError) {
            return response.status(400).send({ message: error.message });
        }
        throw error;
    }
}

export async function excluirClienteController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await excluirClienteUseCase({ id });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof ClienteNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ClienteEmUsoError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}
