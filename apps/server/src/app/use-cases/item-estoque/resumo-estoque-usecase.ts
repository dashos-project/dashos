import { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { prisma } from "../../../lib/prisma/prisma.js";
import type { TipoItem } from "../movimentacao-estoque/shared/item-estoque.js";

interface ILinhaResumo {
    total: number;
    disponiveis: number;
    sem_estoque: number;
    estoque_baixo: number;
    unidades: number;
    custo_total: string;
    itens_sem_custo: number;
    valor_venda: string;
    itens_sem_preco: number;
}

const PREFIXO_COLUNA: Record<TipoItem, string> = { peca: "pec", produto: "pro" };
const TABELA: Record<TipoItem, string> = { peca: "tb_peca", produto: "tb_produto" };

// Indicadores dos itens ATIVOS em uma única varredura agregada. Valores monetários consideram só o saldo
// positivo; itens com saldo e sem custo/preço são contados à parte para o total não parecer completo.
export async function resumoEstoqueUseCase(tipo: TipoItem) {
    const coluna = (nome: string) => Prisma.raw(`${PREFIXO_COLUNA[tipo]}_${nome}`);
    const atual = coluna("estoque_atual");
    const minimo = coluna("estoque_minimo");
    const custo = coluna("preco_custo");
    const venda = coluna("preco_venda");

    const [linha] = await prisma.$queryRaw<ILinhaResumo[]>`
        SELECT COUNT(*)::int                                                              AS total,
               COUNT(*) FILTER (WHERE ${atual} > 0)::int                                  AS disponiveis,
               COUNT(*) FILTER (WHERE ${atual} <= 0)::int                                 AS sem_estoque,
               COUNT(*) FILTER (WHERE ${atual} > 0 AND ${minimo} > 0 AND ${atual} <= ${minimo})::int AS estoque_baixo,
               COALESCE(SUM(GREATEST(${atual}, 0)), 0)::int                               AS unidades,
               COALESCE(SUM(${atual} * ${custo}) FILTER (WHERE ${atual} > 0), 0)::numeric(14, 2)::text AS custo_total,
               COUNT(*) FILTER (WHERE ${atual} > 0 AND ${custo} IS NULL)::int             AS itens_sem_custo,
               COALESCE(SUM(${atual} * ${venda}) FILTER (WHERE ${atual} > 0 AND ${venda} > 0), 0)::numeric(14, 2)::text AS valor_venda,
               COUNT(*) FILTER (WHERE ${atual} > 0 AND (${venda} IS NULL OR ${venda} <= 0))::int AS itens_sem_preco
          FROM ${Prisma.raw(TABELA[tipo])}
         WHERE ${coluna("ativo")}`;

    return {
        resumo: {
            total: linha?.total ?? 0,
            disponiveis: linha?.disponiveis ?? 0,
            semEstoque: linha?.sem_estoque ?? 0,
            estoqueBaixo: linha?.estoque_baixo ?? 0,
            unidades: linha?.unidades ?? 0,
            custoTotal: linha?.custo_total ?? "0.00",
            itensSemCusto: linha?.itens_sem_custo ?? 0,
            valorVenda: linha?.valor_venda ?? "0.00",
            itensSemPreco: linha?.itens_sem_preco ?? 0,
        },
    };
}
