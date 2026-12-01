// src/app/use-cases/peca-usecase.ts
import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import type { Peca, Prisma } from "../../lib/prisma/generated/prisma/client.js";
import { registrarEstoqueInicial } from "./movimentacao-estoque/shared/estoque-inicial.js";
import { codigoEmUso, definirCodigo, travarCodigos } from "./item-estoque/codigo-item.js";
import { filtroSituacaoPeca, ordenacaoItem, type OrdemItem, type SituacaoEstoque } from "./item-estoque/situacao-estoque.js";
import {
    PecaJaExisteError,
    PecaNaoEncontradaError,
    PecaEmUsoError,
    FornecedorNaoEncontradoError,
} from "../errors/peca-errors.js";

const incluirRelacionamentos = {
    fornecedor: { select: { id: true, nomeFantasia: true } },
} as const;

// tipos compartilhados
// estoqueAtual não entra aqui, só deve mudar por movimentação de estoque.
interface IDadosPeca {
    fornecedorId?: string | null | undefined;
    cod?: string | null | undefined;
    nome?: string | undefined;
    desc?: string | null | undefined;
    marcaCompativel?: string | null | undefined;
    modeloCompativel?: string | null | undefined;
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
interface ICriarPecaRequest extends IDadosPeca {
    nome: string;
    usuarioId: string;
    estoqueInicial?: number | undefined; // > 0 → movimentação "Estoque inicial" na mesma transação
}

// Código omitido → próximo da sequência; o código e o saldo de abertura são gravados atomicamente com o item.
export async function criarPecaUseCase({ usuarioId, estoqueInicial, ...dados }: ICriarPecaRequest) {
    const id = await prisma.$transaction(async (tx) => {
        await garantirFornecedorExiste(tx, dados.fornecedorId);
        await travarCodigos(tx, "peca");
        const cod = await definirCodigo(tx, "peca", dados.cod);
        if (cod === null) throw new PecaJaExisteError();

        const peca = await tx.peca.create({ data: { ...removeUndefined(dados), cod }, select: { id: true } });
        if (estoqueInicial && estoqueInicial > 0) {
            await registrarEstoqueInicial(tx, { item: { tipoItem: "peca", id: peca.id }, quantidade: estoqueInicial, usuarioId });
        }
        return peca.id;
    }, { timeout: 20_000, maxWait: 10_000 });

    const peca = await prisma.peca.findUniqueOrThrow({ where: { id }, include: incluirRelacionamentos });
    return { peca };
}

// --- READ ---
interface IListarPecasRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
    fornecedorId?: string | undefined;
    situacoes?: SituacaoEstoque[] | undefined;
    ordem: OrdemItem;
}

export async function listarPecasUseCase({
    pagina, limite, busca, ativo, fornecedorId, situacoes, ordem,
}: IListarPecasRequest) {
    const where: Prisma.PecaWhereInput = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(fornecedorId ? { fornecedorId } : {}),
        AND: [
            ...(busca
                ? [{
                    OR: [
                        { nome: { contains: busca, mode: "insensitive" as const } },
                        { cod: { contains: busca, mode: "insensitive" as const } },
                        { marcaCompativel: { contains: busca, mode: "insensitive" as const } },
                        { modeloCompativel: { contains: busca, mode: "insensitive" as const } },
                    ],
                }]
                : []),
            ...(situacoes && situacoes.length > 0 ? [filtroSituacaoPeca(situacoes)] : []),
        ],
    };

    const [itens, total] = await prisma.$transaction([
        prisma.peca.findMany({
            where,
            include: incluirRelacionamentos,
            orderBy: ordenacaoItem(ordem),
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.peca.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}

// --- READ (um) ---
export async function buscarPecaUseCase({ id }: { id: string }) {
    const peca = await prisma.peca.findUnique({
        where: { id },
        include: incluirRelacionamentos,
    });
    if (!peca) throw new PecaNaoEncontradaError();

    return { peca };
}

// --- UPDATE ---
interface IAtualizarPecaRequest extends IDadosPeca {
    id: string;
    ativo?: boolean | undefined;
}

export async function atualizarPecaUseCase({
    id, ...campos
}: IAtualizarPecaRequest) {
    const existente: Peca | null = await prisma.peca.findUnique({ where: { id } });
    if (!existente) throw new PecaNaoEncontradaError();

    if (campos.fornecedorId && campos.fornecedorId !== existente.fornecedorId) {
        await garantirFornecedorExiste(prisma, campos.fornecedorId);
    }

    const alteraCodigo = campos.cod !== undefined && campos.cod !== existente.cod;
    const peca = await prisma.$transaction(async (tx) => {
        if (alteraCodigo && campos.cod) {
            await travarCodigos(tx, "peca");
            if (await codigoEmUso(tx, "peca", campos.cod, id)) throw new PecaJaExisteError();
        }
        return tx.peca.update({
            where: { id },
            data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
            include: incluirRelacionamentos,
        });
    });

    return { peca };
}

// --- DELETE ---
export async function excluirPecaUseCase({ id }: { id: string }): Promise<void> {
    const existente = await prisma.peca.findUnique({ where: { id } });
    if (!existente) throw new PecaNaoEncontradaError();

    const [usosEmOs, movimentacoes] = await Promise.all([
        prisma.pecaPorOs.count({ where: { pecaId: id } }),
        prisma.movimentacaoEstoque.count({ where: { pecaId: id } }),
    ]);
    if (usosEmOs + movimentacoes > 0) throw new PecaEmUsoError();

    await prisma.peca.delete({ where: { id } });
}
