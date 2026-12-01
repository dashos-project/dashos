import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../../lib/utils/dinheiro.js";
import { aplicarMovimentacao, type IItemEstoque } from "./item-estoque.js";
import { tipoAutomaticoDoSentido, type Sentido } from "./tipo-movimentacao.js";

// documento que originou a movimentação (preenche tb_ordem_servico_ods_id ou tb_venda_ven_id)
export type OrigemMovimentacao = { osId: string } | { vendaId: string };

interface IMovimentarAutomatico {
    item: IItemEstoque;
    sentido: Sentido;
    quantidade: number;
    origem: OrigemMovimentacao;
    usuarioId: string;
    custoUnitario?: Prisma.Decimal | null | undefined; // omitido → preço de custo atual do item
    obs: string;
}

// lançamento automático usado pelos módulos de peça por OS e produto da venda: altera o saldo do item
// (com trava FOR UPDATE e sem deixar o estoque negativo) e registra a movimentação na MESMA transação
export async function movimentarEstoqueAutomatico(
    tx: Prisma.TransactionClient,
    { item, sentido, quantidade, origem, usuarioId, custoUnitario, obs }: IMovimentarAutomatico,
) {
    const tipoMovimentacaoId = await tipoAutomaticoDoSentido(tx, sentido, "osId" in origem ? "os" : "venda");
    const { anterior, atualizado } = await aplicarMovimentacao(tx, {
        item,
        sentido,
        quantidade,
        permitirInativo: sentido === "E",
    });

    const custoBase = custoUnitario !== undefined ? custoUnitario : anterior.precoCusto;
    const custo = custoBase === null ? null : dinheiro(custoBase);
    await tx.movimentacaoEstoque.create({
        data: {
            tipoMovimentacaoId,
            ...(item.tipoItem === "peca" ? { pecaId: item.id } : { produtoId: item.id }),
            ...origem,
            usuarioId,
            quantidade,
            custoUnitario: custo,
            custoTotal: custo ? dinheiro(custo.times(quantidade)) : 0,
            obs,
        },
    });
    return atualizado;
}
