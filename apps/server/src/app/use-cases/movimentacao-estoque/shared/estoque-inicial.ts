import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../../lib/utils/dinheiro.js";
import { aplicarMovimentacao, type IItemEstoque } from "./item-estoque.js";
import { tipoEstoqueInicial } from "./tipo-movimentacao.js";

interface IRegistrarEstoqueInicial {
    item: IItemEstoque;
    quantidade: number;
    usuarioId: string;
}

// saldo de abertura do item recém-criado, na mesma transação do cadastro: o item nunca fica com saldo
// sem a movimentação "Estoque inicial" correspondente (e vice-versa)
export async function registrarEstoqueInicial(tx: Prisma.TransactionClient, { item, quantidade, usuarioId }: IRegistrarEstoqueInicial) {
    const tipoMovimentacaoId = await tipoEstoqueInicial(tx);
    const { anterior } = await aplicarMovimentacao(tx, { item, sentido: "E", quantidade });

    const custo = anterior.precoCusto === null ? null : dinheiro(anterior.precoCusto);
    await tx.movimentacaoEstoque.create({
        data: {
            tipoMovimentacaoId,
            ...(item.tipoItem === "peca" ? { pecaId: item.id } : { produtoId: item.id }),
            usuarioId,
            quantidade,
            custoUnitario: custo,
            custoTotal: custo ? dinheiro(custo.times(quantidade)) : 0,
            obs: "Saldo informado no cadastro",
        },
    });
}
