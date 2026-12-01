import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { movimentarEstoqueAutomatico } from "../../movimentacao-estoque/shared/movimentacao-automatica.js";

export interface ILinhaProdutoVenda {
    vendaId: string;
    produtoId: string;
    quantidade: number;
}

// baixa de estoque de UMA linha (saída): decrementa tb_produto e registra a movimentação da venda
export async function baixarLinha(tx: Prisma.TransactionClient, linha: ILinhaProdutoVenda, usuarioId: string, codigoVenda: string) {
    await movimentarEstoqueAutomatico(tx, {
        item: { tipoItem: "produto", id: linha.produtoId },
        sentido: "S",
        quantidade: linha.quantidade,
        origem: { vendaId: linha.vendaId },
        usuarioId,
        obs: `Baixa pela ${codigoVenda}`,
    });
}

// estorno de UMA linha (entrada): devolve ao estoque e registra a movimentação da venda
export async function estornarLinha(
    tx: Prisma.TransactionClient,
    linha: ILinhaProdutoVenda,
    usuarioId: string,
    codigoVenda: string,
    motivo: string,
) {
    await movimentarEstoqueAutomatico(tx, {
        item: { tipoItem: "produto", id: linha.produtoId },
        sentido: "E",
        quantidade: linha.quantidade,
        origem: { vendaId: linha.vendaId },
        usuarioId,
        obs: `Estorno (${motivo}) da ${codigoVenda}`,
    });
}
