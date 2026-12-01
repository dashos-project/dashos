import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { decimal, dinheiro } from "../../../../lib/utils/dinheiro.js";
import { DescontoInvalidoError, TotalAbaixoDoRecebidoError } from "../../../errors/venda-errors.js";
import { idsStatusPago } from "./registrar-pagamento.js";

// recalcula SEMPRE no servidor, a partir das linhas gravadas:
//   valorSubtotal = valor devido da OS (venda de OS) + Σ produtos
//   valorTotal    = valorSubtotal - descontoTotal
// o desconto incide só sobre os produtos: o valor da OS é o aprovado/definido na própria OS
export async function recalcularTotaisVenda(
    tx: Prisma.TransactionClient,
    vendaId: string,
    descontoTotal: Prisma.Decimal,
    valorOs: Prisma.Decimal = decimal(0),
) {
    const soma = await tx.produtoVenda.aggregate({ where: { vendaId }, _sum: { valorTotal: true } });
    const valorProdutos = dinheiro(soma._sum.valorTotal ?? 0);
    const desconto = dinheiro(descontoTotal);
    if (desconto.gt(0) && desconto.gte(valorProdutos)) throw new DescontoInvalidoError(valorProdutos.toFixed(2));
    const valorSubtotal = dinheiro(valorProdutos.plus(valorOs));
    const valorTotal = dinheiro(valorSubtotal.minus(desconto));

    await tx.venda.update({
        where: { id: vendaId },
        data: { valorSubtotal, descontoTotal: desconto, valorTotal, dtAtualizacao: new Date() },
    });
    return { valorSubtotal, descontoTotal: desconto, valorTotal };
}

// valor efetivamente recebido na venda: Σ (valor pago - troco) dos pagamentos com status "pago", menos os
// reembolsos registrados (tb_reembolso). Os pagamentos originais nunca são alterados por uma devolução.
export async function valorPagoDaVenda(tx: Prisma.TransactionClient, vendaId: string) {
    const statusPago = await idsStatusPago(tx);
    const soma = await tx.pagamento.aggregate({
        where: { vendaId, statusPagamentoId: { in: statusPago } },
        _sum: { valorPago: true, troco: true },
    });
    const reembolsado = await valorReembolsadoDaVenda(tx, vendaId);
    return dinheiro(decimal(soma._sum.valorPago ?? 0).minus(decimal(soma._sum.troco ?? 0)).minus(reembolsado));
}

export async function valorReembolsadoDaVenda(tx: Prisma.TransactionClient, vendaId: string) {
    const soma = await tx.reembolso.aggregate({ where: { vendaId }, _sum: { valor: true } });
    return dinheiro(soma._sum.valor ?? 0);
}

// recebido acima do total da venda (ex.: nova proposta aprovada com valor menor): valor a devolver ao cliente
export function creditoDaVenda(valorTotal: Prisma.Decimal, pago: Prisma.Decimal) {
    const credito = pago.minus(valorTotal);
    return credito.isNegative() ? decimal(0) : dinheiro(credito);
}

// após alterar produtos/desconto de uma venda que já recebeu: o total não pode ficar abaixo do recebido
export async function garantirTotalCobreRecebido(tx: Prisma.TransactionClient, vendaId: string, valorTotal: Prisma.Decimal) {
    const pago = await valorPagoDaVenda(tx, vendaId);
    if (valorTotal.lt(pago)) throw new TotalAbaixoDoRecebidoError(pago.toFixed(2));
}

export function saldoDaVenda(valorTotal: Prisma.Decimal, pago: Prisma.Decimal) {
    const saldo = valorTotal.minus(pago);
    return saldo.isNegative() ? decimal(0) : dinheiro(saldo);
}
