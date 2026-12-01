import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../../lib/utils/dinheiro.js";
import {
    FormaPagamentoInvalidaError,
    PagamentoExcedeSaldoError,
    PagamentoNaoAutorizadoError,
    ParcelamentoNaoPermitidoError,
    ParcelasExcedidasError,
    StatusPagamentoNaoConfiguradoError,
    TrocoNaoPermitidoError,
    ValorPagamentoInvalidoError,
    ValorRecebidoInsuficienteError,
} from "../../../errors/venda-errors.js";
import { normalizarNome } from "../../ordem-servico/shared/fluxo-status.js";

// perfis que registram e conferem pagamentos (venda avulsa e OS). "Atendente" ainda não existe em
// tb_perfil: enquanto não for cadastrado, somente o Admin registra pagamentos.
export const PERFIS_PAGAMENTO = ["Admin", "Atendente"];

export function garantirPerfilDePagamento(perfilNome: string | undefined) {
    if (!perfilNome || !PERFIS_PAGAMENTO.includes(perfilNome)) throw new PagamentoNaoAutorizadoError();
}

export interface ILinhaPagamento {
    formaPagamentoId: number;
    valor: number;                        // valor abatido do saldo
    parcelas?: number | undefined;
    valorRecebido?: number | undefined;   // entregue pelo cliente (só formas com troco); troco = recebido - valor
}

export interface IDadosPagamento {
    pagamentos: ILinhaPagamento[];
    chaveIdempotencia?: string | undefined;
}

interface IRegistrarPagamentosNaVenda extends IDadosPagamento {
    vendaId: string;
    saldo: Prisma.Decimal; // saldo a pagar ANTES deste registro (calculado por quem chama)
    finalizarAoQuitar: boolean;
}

export interface ILinhaRegistrada {
    formaNome: string;
    valor: Prisma.Decimal;
    troco: Prisma.Decimal;
    parcelas: number;
}

const NOMES_STATUS_PAGO = ["pago", "paga", "confirmado", "pagamento confirmado", "aprovado", "quitado", "concluido"];

// somente pagamentos com status "pago" contam como recebidos (um status cancelado/estornado futuro não soma)
export function ehStatusPago(nome: string) {
    return NOMES_STATUS_PAGO.includes(normalizarNome(nome));
}

export async function idsStatusPago(tx: Prisma.TransactionClient) {
    const todos = await tx.statusPagamento.findMany({ orderBy: { id: "asc" } });
    return todos.filter((s) => ehStatusPago(s.nome)).map((s) => s.id);
}

// reenvio do mesmo registro (duplo clique, nova tentativa após falha de rede): as linhas já gravadas valem
export async function registroJaGravado(tx: Prisma.TransactionClient, vendaId: string, chave: string | undefined) {
    if (!chave) return false;
    return (await tx.pagamento.count({ where: { vendaId, chaveIdempotencia: chave } })) > 0;
}

// grava as linhas de UM registro de pagamento (uma ou mais formas) em tb_pagamento, tudo ou nada.
// A soma dos valores não pode exceder o saldo; o excedente entregue em dinheiro vira troco da própria linha.
export async function registrarPagamentosNaVenda(
    tx: Prisma.TransactionClient,
    { vendaId, saldo, pagamentos, chaveIdempotencia, finalizarAoQuitar }: IRegistrarPagamentosNaVenda,
) {
    if (pagamentos.length === 0) throw new ValorPagamentoInvalidoError("informe ao menos uma forma de pagamento.");
    if (saldo.lte(0)) throw new PagamentoExcedeSaldoError("0.00");

    const [statusId] = await idsStatusPago(tx);
    if (statusId === undefined) throw new StatusPagamentoNaoConfiguradoError();

    const formas = await tx.formaPagamento.findMany({
        where: { id: { in: [...new Set(pagamentos.map((p) => p.formaPagamentoId))] } },
    });

    let total = dinheiro(0);
    const linhas: (ILinhaRegistrada & { formaPagamentoId: number; recebido: Prisma.Decimal })[] = [];
    for (const linha of pagamentos) {
        const forma = formas.find((f) => f.id === linha.formaPagamentoId);
        if (!forma || !forma.ativo) throw new FormaPagamentoInvalidaError();

        const valor = dinheiro(linha.valor);
        if (valor.lte(0)) throw new ValorPagamentoInvalidoError("informe um valor maior que zero.");

        const parcelas = linha.parcelas ?? 1;
        if (parcelas > 1 && !forma.permiteParcelamento) throw new ParcelamentoNaoPermitidoError(forma.nome);
        if (parcelas > forma.maxParcelas && forma.permiteParcelamento) throw new ParcelasExcedidasError(forma.nome, forma.maxParcelas);

        let recebido = valor;
        if (linha.valorRecebido !== undefined) {
            recebido = dinheiro(linha.valorRecebido);
            if (!forma.requerTroco && !recebido.equals(valor)) throw new TrocoNaoPermitidoError(forma.nome);
            if (recebido.lt(valor)) throw new ValorRecebidoInsuficienteError();
        }

        total = dinheiro(total.plus(valor));
        linhas.push({ formaPagamentoId: forma.id, formaNome: forma.nome, valor, recebido, troco: dinheiro(recebido.minus(valor)), parcelas });
    }
    if (total.gt(saldo)) throw new PagamentoExcedeSaldoError(saldo.toFixed(2));

    // pag_valor_pago guarda o valor entregue pelo cliente; o recebido líquido da linha é valor_pago - troco
    await tx.pagamento.createMany({
        data: linhas.map((l) => ({
            vendaId,
            formaPagamentoId: l.formaPagamentoId,
            statusPagamentoId: statusId,
            valorPago: l.recebido,
            troco: l.troco,
            parcelas: l.parcelas,
            chaveIdempotencia: chaveIdempotencia ?? null,
        })),
    });

    const saldoRestante = dinheiro(saldo.minus(total));
    if (saldoRestante.isZero() && finalizarAoQuitar) {
        await tx.venda.update({ where: { id: vendaId }, data: { status: "finalizada", dtAtualizacao: new Date() } });
    }
    return { aplicado: total, linhas, saldoRestante };
}

export function descreverLinhas(linhas: ILinhaRegistrada[]) {
    return linhas
        .map((l) => `${l.formaNome}${l.parcelas > 1 ? ` ${l.parcelas}x` : ""} R$ ${l.valor.toFixed(2)}${l.troco.gt(0) ? ` (troco R$ ${l.troco.toFixed(2)})` : ""}`)
        .join(", ");
}
