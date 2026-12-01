import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import type { Sentido } from "./tipo-movimentacao.js";
import {
    EstoqueInsuficienteError,
    ItemEstoqueNaoEncontradoError,
    ItemInativoError,
} from "../../../errors/movimentacao-estoque-errors.js";

export type TipoItem = "peca" | "produto";

export interface IItemEstoque {
    tipoItem: TipoItem;
    id: string;
}

interface IAplicarMovimentacao {
    item: IItemEstoque;
    sentido: Sentido;
    quantidade: number;
    precoCusto?: Prisma.Decimal | undefined; // informado → passa a ser o preço de custo do item
    // estornos automáticos (OS/venda) devolvem ao estoque mesmo que o item tenha sido desativado depois
    permitirInativo?: boolean | undefined;
}

const selecionarItem = {
    id: true, nome: true, ativo: true, estoqueAtual: true, precoCusto: true, dtCriacao: true,
} as const;

// lê o item e trava a linha (FOR UPDATE) para o restante da transação
export async function carregarItem(tx: Prisma.TransactionClient, item: IItemEstoque) {
    const linhas = item.tipoItem === "peca"
        ? await tx.$queryRaw<{ id: string }[]>`SELECT pec_id AS id FROM tb_peca WHERE pec_id = ${item.id}::uuid FOR UPDATE`
        : await tx.$queryRaw<{ id: string }[]>`SELECT pro_id AS id FROM tb_produto WHERE pro_id = ${item.id}::uuid FOR UPDATE`;
    if (linhas.length === 0) throw new ItemEstoqueNaoEncontradoError(item.tipoItem);

    const registro = item.tipoItem === "peca"
        ? await tx.peca.findUnique({ where: { id: item.id }, select: selecionarItem })
        : await tx.produto.findUnique({ where: { id: item.id }, select: selecionarItem });
    if (!registro) throw new ItemEstoqueNaoEncontradoError(item.tipoItem);
    return registro;
}

// aplica a entrada/saída no estoque da peça ou do produto. Saída nunca deixa o estoque negativo.
export async function aplicarMovimentacao(
    tx: Prisma.TransactionClient,
    { item, sentido, quantidade, precoCusto, permitirInativo }: IAplicarMovimentacao,
) {
    const atual = await carregarItem(tx, item);

    if (sentido === "E" && !atual.ativo && !permitirInativo) throw new ItemInativoError(item.tipoItem);
    if (sentido === "S" && atual.estoqueAtual < quantidade) {
        throw new EstoqueInsuficienteError(atual.nome, atual.estoqueAtual);
    }

    const data = {
        estoqueAtual: sentido === "E" ? { increment: quantidade } : { decrement: quantidade },
        ...(precoCusto !== undefined ? { precoCusto } : {}),
        dtAtualizacao: new Date(),
    };
    const atualizado = item.tipoItem === "peca"
        ? await tx.peca.update({ where: { id: item.id }, data, select: selecionarItem })
        : await tx.produto.update({ where: { id: item.id }, data, select: selecionarItem });

    return { anterior: atual, atualizado };
}
