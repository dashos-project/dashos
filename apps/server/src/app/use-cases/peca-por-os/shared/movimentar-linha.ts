import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { QuantidadePecaInvalidaError } from "../../../errors/peca-por-os-errors.js";
import { movimentarEstoqueAutomatico } from "../../movimentacao-estoque/shared/movimentacao-automatica.js";

export interface ILinhaPecaOs {
    id: string;
    osId: string;
    pecaId: string;
    qtd: Prisma.Decimal;
    valUniCusto: Prisma.Decimal | null;
}

// ppo_qtd é DECIMAL(10,2), mas o estoque de tb_peca é controlado em unidades inteiras
function quantidadeInteira(linha: ILinhaPecaOs): number {
    const qtd = linha.qtd.toNumber();
    if (!Number.isInteger(qtd) || qtd <= 0) throw new QuantidadePecaInvalidaError();
    return qtd;
}

// baixa de estoque de UMA linha (saída): decrementa tb_peca, registra a movimentação e marca a linha
export async function baixarLinha(tx: Prisma.TransactionClient, linha: ILinhaPecaOs, usuarioId: string, codigoOs: string) {
    await movimentarEstoqueAutomatico(tx, {
        item: { tipoItem: "peca", id: linha.pecaId },
        sentido: "S",
        quantidade: quantidadeInteira(linha),
        origem: { osId: linha.osId },
        usuarioId,
        custoUnitario: linha.valUniCusto,
        obs: `Baixa por uso na ${codigoOs}`,
    });
    await tx.pecaPorOs.update({ where: { id: linha.id }, data: { estoqueBaixado: true } });
}

// estorno de UMA linha já baixada (entrada): devolve ao estoque, registra a movimentação e desmarca a linha
export async function estornarLinha(
    tx: Prisma.TransactionClient,
    linha: ILinhaPecaOs,
    usuarioId: string,
    codigoOs: string,
    motivo: string,
) {
    await movimentarEstoqueAutomatico(tx, {
        item: { tipoItem: "peca", id: linha.pecaId },
        sentido: "E",
        quantidade: quantidadeInteira(linha),
        origem: { osId: linha.osId },
        usuarioId,
        custoUnitario: linha.valUniCusto,
        obs: `Estorno (${motivo}) da ${codigoOs}`,
    });
    await tx.pecaPorOs.update({ where: { id: linha.id }, data: { estoqueBaixado: false } });
}
