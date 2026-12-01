import { z } from "zod";
import type { Request, Response } from "express";
import { sugerirCodigoUseCase } from "../app/use-cases/item-estoque/codigo-item.js";
import { resumoEstoqueUseCase } from "../app/use-cases/item-estoque/resumo-estoque-usecase.js";
import { ORDENS_ITEM, SITUACOES_ESTOQUE } from "../app/use-cases/item-estoque/situacao-estoque.js";
import { MovimentacaoEstoqueError } from "../app/errors/movimentacao-estoque-errors.js";
import { usuarioDaRequisicao } from "./movimentacao-estoque/shared/schemas.js";
import {
    criarProdutoUseCase,
    listarProdutosUseCase,
    buscarProdutoUseCase,
    atualizarProdutoUseCase,
    excluirProdutoUseCase,
} from "../app/use-cases/produto-usecase.js";
import {
    ProdutoJaExisteError,
    ProdutoNaoEncontradoError,
    ProdutoEmUsoError,
    FornecedorNaoEncontradoError,
} from "../app/errors/produto-errors.js";

// --- schemas compartilhados ---
const schemaIdParams = z.object({
    id: z.uuid(),
});

const schemaPreco = z.number().nonnegative().max(9_999_999_999.99);

const schemaCamposProduto = z.object({
    fornecedorId: z.uuid().nullish(),
    cod: z.string().trim().min(1).max(50).nullish(),
    nome: z.string().trim().min(3, "O nome deve ter ao menos 3 caracteres.").max(150),
    desc: z.string().nullish(),
    categoria: z.string().trim().max(100).nullish(),
    precoCusto: schemaPreco.nullish(),
    precoVenda: schemaPreco.nullish(),
    estoqueMinimo: z.number().int().nonnegative().optional(),
    localizacao: z.string().trim().max(80).nullish(),
});

// estoqueInicial > 0 gera a movimentação "Estoque inicial"; depois disso o saldo só muda por movimentação
const schemaCriarBody = schemaCamposProduto.extend({
    estoqueInicial: z.number().int().nonnegative().max(100_000).optional(),
});

const schemaAtualizarBody = schemaCamposProduto
    .partial()                          // todos os campos viram opcionais
    // o código é obrigatório depois do cadastro: pode ser trocado, não removido
    .extend({ ativo: z.boolean().optional(), cod: z.string().trim().min(1).max(50).optional() })
    .refine((body) => Object.keys(body).length > 0, {
        message: "Informe ao menos um campo para atualizar.",
    });

const schemaListarQuery = z.object({
    pagina: z.coerce.number().int().positive().default(1),
    limite: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().min(1).optional(),
    ativo: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
    fornecedorId: z.uuid().optional(),
    // uma ou mais situações separadas por vírgula (ex.: "baixo,sem_estoque")
    situacaoEstoque: z
        .string()
        .transform((valor) => valor.split(",").map((parte) => parte.trim()).filter(Boolean))
        .pipe(z.array(z.enum(SITUACOES_ESTOQUE)))
        .optional(),
    ordem: z.enum(ORDENS_ITEM).default("nome_asc"),
    categoria: z.string().trim().min(1).optional(),
});

export async function criarProdutoController(request: Request, response: Response) {
    try {
        const dados = schemaCriarBody.parse(request.body);
        const data = await criarProdutoUseCase({ ...dados, usuarioId: usuarioDaRequisicao(request) });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof FornecedorNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ProdutoJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        if (error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}

export async function listarProdutosController(request: Request, response: Response) {
    const { situacaoEstoque, ...filtros } = schemaListarQuery.parse(request.query);
    const data = await listarProdutosUseCase({ ...filtros, situacoes: situacaoEstoque });
    return response.status(200).send(data);
}

export async function buscarProdutoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const data = await buscarProdutoUseCase({ id });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof ProdutoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}

export async function atualizarProdutoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarProdutoUseCase({ id, ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (
            error instanceof ProdutoNaoEncontradoError ||
            error instanceof FornecedorNaoEncontradoError
        ) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ProdutoJaExisteError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function excluirProdutoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        await excluirProdutoUseCase({ id });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof ProdutoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ProdutoEmUsoError) {
            return response.status(409).send({ message: error.message });
        }
        throw error;
    }
}

export async function proximoCodigoProdutoController(_request: Request, response: Response) {
    const data = await sugerirCodigoUseCase("produto");
    return response.status(200).send(data);
}

export async function resumoProdutosController(_request: Request, response: Response) {
    const data = await resumoEstoqueUseCase("produto");
    return response.status(200).send(data);
}
