import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { decimal, dinheiro } from "../../../../lib/utils/dinheiro.js";
import { FormaReembolsoInvalidaError, ReembolsoExcedeLimiteError } from "../../../errors/ordem-servico-errors.js";
import { idsStatusPago } from "./registrar-pagamento.js";

interface IRegistrarReembolsoNaVenda {
    vendaId: string;
    osId: string | null;
    formaPagamentoId: number;
    valor: Prisma.Decimal;
    motivo: string;
    usuarioId: string;
}

// Devolução ao cliente com registro próprio (tb_reembolso), vinculada à venda e aos recebimentos de origem
// (tb_reembolso_pagamento). O valor é atribuído aos recebimentos mais recentes primeiro, até o líquido de cada um
// (valor pago - troco - reembolsos anteriores). Os pagamentos originais não são alterados.
// Os limites de negócio (crédito, apuração do cancelamento) são validados por quem chama.
export async function registrarReembolsoNaVenda(tx: Prisma.TransactionClient, dados: IRegistrarReembolsoNaVenda) {
    const forma = await tx.formaPagamento.findUnique({ where: { id: dados.formaPagamentoId } });
    if (!forma || !forma.ativo) throw new FormaReembolsoInvalidaError();

    const pagamentos = await tx.pagamento.findMany({
        where: { vendaId: dados.vendaId, statusPagamentoId: { in: await idsStatusPago(tx) } },
        include: { reembolsos: { select: { valor: true } } },
        orderBy: { data: "desc" },
    });

    let restante = dinheiro(dados.valor);
    const parcelas: { pagamentoId: string; valor: Prisma.Decimal }[] = [];
    for (const pagamento of pagamentos) {
        if (restante.lte(0)) break;
        const jaDevolvido = pagamento.reembolsos.reduce((soma, r) => soma.plus(r.valor), decimal(0));
        const disponivel = dinheiro(pagamento.valorPago.minus(pagamento.troco).minus(jaDevolvido));
        if (disponivel.lte(0)) continue;
        const parcela = disponivel.lt(restante) ? disponivel : restante;
        parcelas.push({ pagamentoId: pagamento.id, valor: parcela });
        restante = dinheiro(restante.minus(parcela));
    }
    if (restante.gt(0)) throw new ReembolsoExcedeLimiteError(dinheiro(dados.valor.minus(restante)).toFixed(2));

    return tx.reembolso.create({
        data: {
            vendaId: dados.vendaId,
            osId: dados.osId,
            formaPagamentoId: forma.id,
            usuarioId: dados.usuarioId,
            valor: dinheiro(dados.valor),
            motivo: dados.motivo,
            pagamentos: { create: parcelas },
        },
        include: { formaPagamento: { select: { nome: true } } },
    });
}
