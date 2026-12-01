import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { prisma } from "../../../lib/prisma/prisma.js";

// Situação do saldo, calculada a partir de estoqueAtual e estoqueMinimo (sem coluna própria):
// sem_estoque → saldo 0 | baixo → saldo > 0 e até o mínimo (mínimo > 0) | normal → demais com saldo
export const SITUACOES_ESTOQUE = ["normal", "baixo", "sem_estoque"] as const;
export type SituacaoEstoque = (typeof SITUACOES_ESTOQUE)[number];

export const ORDENS_ITEM = ["nome_asc", "nome_desc", "codigo_asc", "codigo_desc", "estoque_asc", "estoque_desc"] as const;
export type OrdemItem = (typeof ORDENS_ITEM)[number];

export function filtroSituacaoPeca(situacoes: readonly SituacaoEstoque[]): Prisma.PecaWhereInput {
    const minimo = prisma.peca.fields.estoqueMinimo;
    const porSituacao: Record<SituacaoEstoque, Prisma.PecaWhereInput> = {
        sem_estoque: { estoqueAtual: { lte: 0 } },
        baixo: { AND: [{ estoqueAtual: { gt: 0 } }, { estoqueMinimo: { gt: 0 } }, { estoqueAtual: { lte: minimo } }] },
        normal: { AND: [{ estoqueAtual: { gt: 0 } }, { OR: [{ estoqueMinimo: { lte: 0 } }, { estoqueAtual: { gt: minimo } }] }] },
    };
    return { OR: situacoes.map((situacao) => porSituacao[situacao]) };
}

export function filtroSituacaoProduto(situacoes: readonly SituacaoEstoque[]): Prisma.ProdutoWhereInput {
    const minimo = prisma.produto.fields.estoqueMinimo;
    const porSituacao: Record<SituacaoEstoque, Prisma.ProdutoWhereInput> = {
        sem_estoque: { estoqueAtual: { lte: 0 } },
        baixo: { AND: [{ estoqueAtual: { gt: 0 } }, { estoqueMinimo: { gt: 0 } }, { estoqueAtual: { lte: minimo } }] },
        normal: { AND: [{ estoqueAtual: { gt: 0 } }, { OR: [{ estoqueMinimo: { lte: 0 } }, { estoqueAtual: { gt: minimo } }] }] },
    };
    return { OR: situacoes.map((situacao) => porSituacao[situacao]) };
}

// o id desempata a ordenação para a paginação não repetir nem pular itens
export function ordenacaoItem(ordem: OrdemItem) {
    const sentido = ordem.endsWith("_desc") ? "desc" as const : "asc" as const;
    if (ordem.startsWith("codigo")) return [{ cod: { sort: sentido, nulls: "last" as const } }, { id: "asc" as const }];
    if (ordem.startsWith("estoque")) return [{ estoqueAtual: sentido }, { nome: "asc" as const }, { id: "asc" as const }];
    return [{ nome: sentido }, { id: "asc" as const }];
}
