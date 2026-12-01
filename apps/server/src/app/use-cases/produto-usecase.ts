// src/app/use-cases/produto-usecase.ts
import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import type { Produto, Prisma } from "../../lib/prisma/generated/prisma/client.js";
import { registrarEstoqueInicial } from "./movimentacao-estoque/shared/estoque-inicial.js";
import { codigoEmUso, definirCodigo, travarCodigos } from "./item-estoque/codigo-item.js";
import { filtroSituacaoProduto, ordenacaoItem, type OrdemItem, type SituacaoEstoque } from "./item-estoque/situacao-estoque.js";
import {
    ProdutoJaExisteError,
    ProdutoNaoEncontradoError,
    ProdutoEmUsoError,
    FornecedorNaoEncontradoError,
} from "../errors/produto-errors.js";

const incluirRelacionamentos = {
    fornecedor: { select: { id: true, nomeFantasia: true } },
} as const;

// tipos compartilhados
// estoqueAtual não entra aqui, só deve mudar por movimentação de estoque.
interface IDadosProduto {
    fornecedorId?: string | null | undefined;
    cod?: string | null | undefined;
    nome?: string | undefined;
    desc?: string | null | undefined;
    categoria?: string | null | undefined;
    precoCusto?: number | null | undefined;
    precoVenda?: number | null | undefined;
    estoqueMinimo?: number | undefined;
    localizacao?: string | null | undefined;
}

async function garantirFornecedorExiste(db: Prisma.TransactionClient, fornecedorId: string | null | undefined) {
    if (!fornecedorId) return;
    const fornecedor = await db.fornecedor.findUnique({ where: { id: fornecedorId } });
    if (!fornecedor) throw new FornecedorNaoEncontradoError();
}

// --- CREATE ---
interface ICriarProdutoRequest extends IDadosProduto {
    nome: string;
    usuarioId: string;
    estoqueInicial?: number | undefined; // > 0 → movimentação "Estoque inicial" na mesma transação
}

// Código omitido → próximo da sequência; o código e o saldo de abertura são gravados atomicamente com o item.
export async function criarProdutoUseCase({ usuarioId, estoqueInicial, ...dados }: ICriarProdutoRequest) {
    const id = await prisma.$transaction(async (tx) => {
        await garantirFornecedorExiste(tx, dados.fornecedorId);
        await travarCodigos(tx, "produto");
        const cod = await definirCodigo(tx, "produto", dados.cod);
        if (cod === null) throw new ProdutoJaExisteError();

        const produto = await tx.produto.create({ data: { ...removeUndefined(dados), cod }, select: { id: true } });
        if (estoqueInicial && estoqueInicial > 0) {
            await registrarEstoqueInicial(tx, { item: { tipoItem: "produto", id: produto.id }, quantidade: estoqueInicial, usuarioId });
        }
        return produto.id;
    }, { timeout: 20_000, maxWait: 10_000 });

    const produto = await prisma.produto.findUniqueOrThrow({ where: { id }, include: incluirRelacionamentos });
    return { produto };
}

// --- READ ---
interface IListarProdutosRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
    fornecedorId?: string | undefined;
    categoria?: string | undefined;
    situacoes?: SituacaoEstoque[] | undefined;
    ordem: OrdemItem;
}

export async function listarProdutosUseCase({
    pagina, limite, busca, ativo, fornecedorId, categoria, situacoes, ordem,
}: IListarProdutosRequest) {
    const where: Prisma.ProdutoWhereInput = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(fornecedorId ? { fornecedorId } : {}),
        ...(categoria ? { categoria: { equals: categoria, mode: "insensitive" as const } } : {}),
        AND: [
            ...(busca
                ? [{
                    OR: [
                        { nome: { contains: busca, mode: "insensitive" as const } },
                        { cod: { contains: busca, mode: "insensitive" as const } },
                        { categoria: { contains: busca, mode: "insensitive" as const } },
                    ],
                }]
                : []),
            ...(situacoes && situacoes.length > 0 ? [filtroSituacaoProduto(situacoes)] : []),
        ],
    };

    const [itens, total] = await prisma.$transaction([
        prisma.produto.findMany({
            where,
            include: incluirRelacionamentos,
            orderBy: ordenacaoItem(ordem),
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.produto.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}

// --- READ (um) ---
export async function buscarProdutoUseCase({ id }: { id: string }) {
    const produto = await prisma.produto.findUnique({
        where: { id },
        include: incluirRelacionamentos,
    });
    if (!produto) throw new ProdutoNaoEncontradoError();

    return { produto };
}

// --- UPDATE ---
interface IAtualizarProdutoRequest extends IDadosProduto {
    id: string;
    ativo?: boolean | undefined;
}

export async function atualizarProdutoUseCase({
    id, ...campos
}: IAtualizarProdutoRequest) {
    const existente: Produto | null = await prisma.produto.findUnique({ where: { id } });
    if (!existente) throw new ProdutoNaoEncontradoError();

    if (campos.fornecedorId && campos.fornecedorId !== existente.fornecedorId) {
        await garantirFornecedorExiste(prisma, campos.fornecedorId);
    }

    const alteraCodigo = campos.cod !== undefined && campos.cod !== existente.cod;
    const produto = await prisma.$transaction(async (tx) => {
        if (alteraCodigo && campos.cod) {
            await travarCodigos(tx, "produto");
            if (await codigoEmUso(tx, "produto", campos.cod, id)) throw new ProdutoJaExisteError();
        }
        return tx.produto.update({
            where: { id },
            data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
            include: incluirRelacionamentos,
        });
    });

    return { produto };
}

// --- DELETE ---
export async function excluirProdutoUseCase({ id }: { id: string }): Promise<void> {
    const existente = await prisma.produto.findUnique({ where: { id } });
    if (!existente) throw new ProdutoNaoEncontradoError();

    const [usosEmVendas, movimentacoes] = await Promise.all([
        prisma.produtoVenda.count({ where: { produtoId: id } }),
        prisma.movimentacaoEstoque.count({ where: { produtoId: id } }),
    ]);
    if (usosEmVendas + movimentacoes > 0) throw new ProdutoEmUsoError();

    await prisma.produto.delete({ where: { id } });
}
