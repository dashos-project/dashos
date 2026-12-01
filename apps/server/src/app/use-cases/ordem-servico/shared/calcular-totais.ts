import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { decimal, dinheiro } from "../../../../lib/utils/dinheiro.js";
import { sincronizarVendaDaOs } from "../../venda/shared/venda-da-os.js";
import type { IContextoOs } from "./carregar-contexto.js";
import { substituirPropostaEnviada } from "./propostas.js";
import { itensExigemReaprovacao, sincronizarReaprovacao } from "./reaprovacao.js";
import { registrarHistorico } from "./registrar-historico.js";
import { SITUACOES_NO_VALOR_PROPOSTO } from "./situacao-item.js";

// recalcula SEMPRE no servidor, a partir das linhas gravadas:
//   valorServicos (mão de obra) = Σ itens de serviço
//   valorPecas                  = Σ peças
//   valorTotal                  = valorServicos + valorPecas
// itens com remoção pendente de aprovação ficam fora (o total é o valor proposto ao cliente).
// não toca em valorOrcado / valorAprovado / valorPago (são fotos/ledger, nunca recalculados)
export async function recalcularTotais(tx: Prisma.TransactionClient, osId: string) {
    const noValor = { osId, situacao: { in: SITUACOES_NO_VALOR_PROPOSTO } };
    const servicos = await tx.itemServicoOs.aggregate({ where: noValor, _sum: { valorTotal: true } });
    const pecas = await tx.pecaPorOs.aggregate({ where: noValor, _sum: { valorTotal: true } });
    const valorServicos = dinheiro(servicos._sum.valorTotal ?? 0);
    const valorPecas = dinheiro(pecas._sum.valorTotal ?? 0);
    const valorTotal = dinheiro(valorServicos.plus(valorPecas));

    await tx.ordemServico.update({
        where: { id: osId },
        data: { valorServicos, valorPecas, valorTotal, dtAtualizacao: new Date() },
    });
    return { valorServicos, valorPecas, valorTotal };
}

// deve ser chamada após qualquer alteração de serviços/peças: recalcula os totais, conduz o ciclo de reaprovação
// quando o escopo já foi acordado com o cliente, propaga o valor devido para a venda da OS (recusando ficar abaixo
// do já recebido) e, se a OS com orçamento aguarda a primeira aprovação, invalida a proposta já enviada/recusada
// (o cliente precisa receber o orçamento atualizado)
export async function aposAlterarItens(tx: Prisma.TransactionClient, contexto: IContextoOs, usuarioId: string) {
    const totais = await recalcularTotais(tx, contexto.os.id);

    if (itensExigemReaprovacao(contexto)) {
        await sincronizarReaprovacao(tx, contexto, usuarioId);
    } else if (
        contexto.exigeOrcamento &&
        contexto.etapa === "aprovacao" &&
        (contexto.os.situacaoOrcamento === "enviado" || contexto.os.situacaoOrcamento === "recusado")
    ) {
        await substituirPropostaEnviada(tx, contexto.os.id);
        await tx.ordemServico.update({
            where: { id: contexto.os.id },
            data: { situacaoOrcamento: "pendente", aprovado: false, dataAprovacao: null },
        });
        await registrarHistorico(tx, {
            osId: contexto.os.id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "orcamento_editado",
            observacao: `Orçamento alterado (total R$ ${totais.valorTotal.toFixed(2)}); é necessário reenviar a proposta.`,
        });
    }

    const os = await tx.ordemServico.findUniqueOrThrow({
        where: { id: contexto.os.id },
        select: { valorTotal: true, valorAprovado: true, valorPago: true },
    });
    await sincronizarVendaDaOs(tx, {
        osId: contexto.os.id,
        valorDevido: valorDevido(os, contexto.exigeOrcamento),
        valorPago: os.valorPago,
    });
    return totais;
}

// valor que o cliente deve pagar: o aprovado (proposta aceita pelo cliente; na OS sem orçamento só existe após uma
// reaprovação) ou, sem aprovação, o total corrente da OS
export function valorDevido(os: { valorTotal: unknown; valorAprovado: unknown }, _exigeOrcamento: boolean) {
    return os.valorAprovado !== null && os.valorAprovado !== undefined
        ? dinheiro(decimal(os.valorAprovado as string))
        : dinheiro(decimal(os.valorTotal as string));
}

export function saldoAPagar(devido: Prisma.Decimal, pago: unknown) {
    const saldo = devido.minus(decimal(pago as string));
    return saldo.isNegative() ? decimal(0) : dinheiro(saldo);
}
