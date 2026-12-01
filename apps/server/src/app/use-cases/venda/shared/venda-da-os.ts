import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../../lib/utils/dinheiro.js";
import {
    AcaoNaoPermitidaNoStatusError,
    OsSemValorAReceberError,
    PagamentoAntecipadoOrcamentoError,
    ValorAbaixoDoRecebidoError,
} from "../../../errors/ordem-servico-errors.js";
import { saldoAPagar, valorDevido } from "../../ordem-servico/shared/calcular-totais.js";
import type { IContextoOs } from "../../ordem-servico/shared/carregar-contexto.js";
import { etapaAceitaPagamento } from "../../ordem-servico/shared/fluxo-status.js";
import { registrarHistorico } from "../../ordem-servico/shared/registrar-historico.js";
import { recalcularTotaisVenda, saldoDaVenda, valorPagoDaVenda } from "./calcular-totais.js";
import { cancelarVenda } from "./cancelar-venda.js";
import { carregarVenda, garantirVendaAberta } from "./carregar-venda.js";
import { codigoVenda, proximoNumeroVenda } from "./numerar-venda.js";
import {
    descreverLinhas,
    registrarPagamentosNaVenda,
    registroJaGravado,
    type IDadosPagamento,
} from "./registrar-pagamento.js";

interface IObterVendaDaOs {
    osId: string;
    codigoOs: string;
    clienteId: string;
    usuarioId: string;
    valorDevido: Prisma.Decimal; // valor que o cliente deve pagar pela OS
}

// venda tipo "O" que cobra a OS (e os produtos vendidos junto): reaproveita a não cancelada; senão cria
// numerando pelo contador da assistência. Criada sob demanda (primeiro pagamento ou OS pronta), sempre
// dentro da transação da OS (a OS já está travada), então nunca existe pagamento sem venda.
export async function obterVendaDaOs(
    tx: Prisma.TransactionClient,
    { osId, codigoOs, clienteId, usuarioId, valorDevido }: IObterVendaDaOs,
) {
    const existente = await tx.venda.findFirst({ where: { osId, tipo: "O", status: { not: "cancelada" } } });
    if (existente) return existente;

    return tx.venda.create({
        data: {
            usuarioId,
            osId,
            clienteId,
            numero: await proximoNumeroVenda(tx),
            tipo: "O",
            status: "aberta",
            valorSubtotal: valorDevido,
            valorTotal: valorDevido,
            descontoTotal: 0,
            observacoes: `Venda gerada para a cobrança da ${codigoOs}.`,
        },
    });
}

interface ISincronizarVendaDaOs {
    osId: string;
    valorDevido: Prisma.Decimal; // novo valor devido da OS, já recalculado
    valorPago: Prisma.Decimal;   // ods_valor_pago
    // nova proposta aprovada abaixo do já recebido: o excedente fica como crédito a devolver por reembolso
    permitirCredito?: boolean | undefined;
}

// ponto ÚNICO de propagação de valores da OS para a venda que a cobra. Chamado após qualquer mudança
// que altere o valor devido (serviços, peças, aprovação). Recusa deixar a OS abaixo do já recebido, exceto na
// aprovação de uma nova proposta pelo cliente (permitirCredito), quando a diferença é devolvida por reembolso;
// recalcula o total da venda aberta.
export async function sincronizarVendaDaOs(
    tx: Prisma.TransactionClient,
    { osId, valorDevido, valorPago, permitirCredito = false }: ISincronizarVendaDaOs,
) {
    if (!permitirCredito && valorDevido.lt(valorPago)) throw new ValorAbaixoDoRecebidoError(dinheiro(valorPago).toFixed(2));

    const venda = await tx.venda.findFirst({ where: { osId, tipo: "O", status: "aberta" } });
    if (!venda) return;
    await carregarVenda(tx, venda.id, true);
    await recalcularTotaisVenda(tx, venda.id, venda.descontoTotal, valorDevido);
}

interface IReceberPagamentosDaOs extends IDadosPagamento {
    contexto: IContextoOs;
    usuarioId: string;
}

// ÚNICA porta de recebimento da OS (tela da OS, venda da OS e sinal na criação). Roda na transação que
// já travou a OS: garante a venda, trava a venda, recalcula o total no servidor, valida o saldo e grava
// as linhas. Não muda o status da OS: a etapa Pagamento é conferida à parte (confirmar pagamento).
export async function receberPagamentosDaOs(
    tx: Prisma.TransactionClient,
    { contexto, usuarioId, pagamentos, chaveIdempotencia }: IReceberPagamentosDaOs,
) {
    const { os, exigeOrcamento, etapa } = contexto;
    if (!etapaAceitaPagamento(exigeOrcamento, etapa)) {
        if (exigeOrcamento && (etapa === "aberta" || etapa === "diagnostico" || etapa === "aprovacao")) {
            throw new PagamentoAntecipadoOrcamentoError();
        }
        throw new AcaoNaoPermitidaNoStatusError("registrar pagamento", os.statusOs.nome);
    }
    const devido = valorDevido(os, exigeOrcamento);
    if (devido.lte(0)) throw new OsSemValorAReceberError();

    const { id: vendaId } = await obterVendaDaOs(tx, {
        osId: os.id,
        codigoOs: os.codigo,
        clienteId: os.clienteId,
        usuarioId,
        valorDevido: devido,
    });
    const venda = await carregarVenda(tx, vendaId, true);
    garantirVendaAberta(venda);
    if (await registroJaGravado(tx, vendaId, chaveIdempotencia)) return;

    const { valorTotal } = await recalcularTotaisVenda(tx, vendaId, venda.descontoTotal, devido);
    const pagoAntes = await valorPagoDaVenda(tx, vendaId);
    const { aplicado, linhas } = await registrarPagamentosNaVenda(tx, {
        vendaId,
        saldo: saldoDaVenda(valorTotal, pagoAntes),
        pagamentos,
        chaveIdempotencia,
        // a venda da OS só é finalizada na entrega: até lá a OS ainda pode mudar de valor
        finalizarAoQuitar: false,
    });

    // o recebido quita PRIMEIRO a parte da OS (até o valor devido); o excedente fica para os produtos
    const pagoVenda = dinheiro(pagoAntes.plus(aplicado));
    const valorPago = dinheiro(pagoVenda.lt(devido) ? pagoVenda : devido);
    await tx.ordemServico.update({ where: { id: os.id }, data: { valorPago, dtAtualizacao: new Date() } });

    await registrarHistorico(tx, {
        osId: os.id,
        statusOsId: os.statusOsId,
        usuarioId,
        evento: "pagamento_registrado",
        observacao: `Recebido R$ ${aplicado.toFixed(2)} (${descreverLinhas(linhas)}) na ${codigoVenda(venda.numero)}. Saldo da OS: R$ ${saldoAPagar(devido, valorPago).toFixed(2)}.`,
    });
}

// cancelamento da OS: cancela as vendas ainda abertas ligadas a ela (devolvendo os produtos ao estoque)
export async function cancelarVendasDaOs(tx: Prisma.TransactionClient, osId: string, usuarioId: string, motivo: string) {
    const vendas = await tx.venda.findMany({ where: { osId, status: "aberta" } });
    for (const venda of vendas) await cancelarVenda(tx, venda, usuarioId, motivo);
}
