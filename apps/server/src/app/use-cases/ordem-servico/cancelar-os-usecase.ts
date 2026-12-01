import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../lib/utils/dinheiro.js";
import {
    ApuracaoCancelamentoObrigatoriaError,
    CancelamentoNaoPermitidoError,
    ReembolsoNaoAutorizadoError,
    ReembolsoPendenteCancelamentoError,
    ValorApuradoExcedeRecebidoError,
    VendaComProdutosCancelamentoError,
} from "../../errors/ordem-servico-errors.js";
import { estornarEstoqueOsUseCase } from "../peca-por-os/estornar-estoque-os-usecase.js";
import { recalcularTotaisVenda, valorPagoDaVenda, valorReembolsadoDaVenda } from "../venda/shared/calcular-totais.js";
import { cancelarVenda } from "../venda/shared/cancelar-venda.js";
import { codigoVenda } from "../venda/shared/numerar-venda.js";
import { cancelarVendasDaOs } from "../venda/shared/venda-da-os.js";
import type { IContextoOs } from "./shared/carregar-contexto.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { etapaDeAprovacao } from "./shared/fluxo-status.js";
import { mudarStatus } from "./shared/mudar-status.js";
import { registrarDecisaoRecusa, SITUACAO_PROPOSTA, ultimaProposta } from "./shared/propostas.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface IApuracaoCancelamento {
    valorRetido: number;     // valor efetivamente devido pelo cliente (serviços executados e materiais utilizados)
    justificativa: string;
}

interface ICancelarOsRequest {
    id: string;
    usuarioId: string;
    perfilNome: string | undefined;
    motivo: string;
    apuracao?: IApuracaoCancelamento | undefined;
}

// Cancelamento após a recusa de uma proposta em OS que já recebeu pagamentos (somente Admin). O valor devido é apurado
// pelo Admin; o excedente precisa ser devolvido antes (reembolso registrado à parte). O recebido que fica com a
// assistência permanece na venda da OS, finalizada com esse valor; sem valor retido, a venda é cancelada. Os
// pagamentos e reembolsos originais são preservados.
async function liquidarVendaNoCancelamento(
    tx: Prisma.TransactionClient,
    contexto: IContextoOs,
    { usuarioId, motivo, perfilNome, apuracao }: ICancelarOsRequest,
) {
    if (perfilNome !== "Admin") throw new ReembolsoNaoAutorizadoError();
    if (!apuracao) throw new ApuracaoCancelamentoObrigatoriaError();

    const venda = await tx.venda.findFirst({ where: { osId: contexto.os.id, tipo: "O", status: "aberta" } });
    if (!venda) return;
    if ((await tx.produtoVenda.count({ where: { vendaId: venda.id } })) > 0) {
        throw new VendaComProdutosCancelamentoError(codigoVenda(venda.numero));
    }

    const recebido = await valorPagoDaVenda(tx, venda.id);
    const retido = dinheiro(apuracao.valorRetido);
    if (retido.gt(recebido)) throw new ValorApuradoExcedeRecebidoError(recebido.toFixed(2));
    if (recebido.gt(retido)) throw new ReembolsoPendenteCancelamentoError(dinheiro(recebido.minus(retido)).toFixed(2));

    const reembolsado = await valorReembolsadoDaVenda(tx, venda.id);
    await registrarHistorico(tx, {
        osId: contexto.os.id,
        statusOsId: contexto.os.statusOsId,
        usuarioId,
        evento: "cancelamento_apurado",
        observacao: `Apuração do cancelamento: valor devido R$ ${retido.toFixed(2)}; reembolsado R$ ${reembolsado.toFixed(2)}. ${apuracao.justificativa}`,
    });

    if (retido.gt(0)) {
        await recalcularTotaisVenda(tx, venda.id, venda.descontoTotal, retido);
        await tx.venda.update({ where: { id: venda.id }, data: { status: "finalizada", dtAtualizacao: new Date() } });
    } else {
        await cancelarVenda(tx, venda, usuarioId, motivo);
    }
    await tx.ordemServico.update({ where: { id: contexto.os.id }, data: { valorPago: retido } });
}

// cancelamento disponível durante todo o fluxo, exceto OS já finalizada/cancelada (executarEmOs recusa
// com OsEncerradaError). Regras: OS com pagamento registrado só pode ser cancelada após a recusa de uma proposta,
// com a apuração dos valores e o reembolso do excedente (ver liquidarVendaNoCancelamento); nas etapas Pagamento e
// Ag. Entrega, só o perfil Admin cancela. O estoque já baixado é devolvido na mesma transação.
export async function cancelarOsUseCase(dados: ICancelarOsRequest) {
    const { id, usuarioId, perfilNome, motivo } = dados;
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        const proposta = await ultimaProposta(tx, id);
        const aposRecusa = contexto.etapa === etapaDeAprovacao(contexto.exigeOrcamento)
            && proposta?.situacao === SITUACAO_PROPOSTA.recusada
            && proposta.decisaoRecusa === null;

        const pagamentosNaVenda = await tx.pagamento.count({ where: { venda: { osId: id } } });
        const possuiPagamentos = contexto.os.valorPago.gt(0) || pagamentosNaVenda > 0;
        if (possuiPagamentos && !aposRecusa) {
            throw new CancelamentoNaoPermitidoError("já existem pagamentos registrados nesta OS; faça o estorno antes.");
        }
        if ((contexto.etapa === "pagamento" || contexto.etapa === "entrega") && perfilNome?.toLowerCase() !== "admin") {
            throw new CancelamentoNaoPermitidoError("nas etapas de pagamento e entrega somente o perfil Admin pode cancelar.");
        }

        if (possuiPagamentos) await liquidarVendaNoCancelamento(tx, contexto, dados);
        if (aposRecusa && proposta) await registrarDecisaoRecusa(tx, proposta.id, "cancelar", motivo);

        await estornarEstoqueOsUseCase(tx, {
            osId: id,
            codigoOs: contexto.os.codigo,
            usuarioId,
            motivo: "cancelamento da OS",
        });
        await cancelarVendasDaOs(tx, id, usuarioId, motivo);
        await mudarStatus(tx, {
            contexto,
            para: "cancelado",
            usuarioId,
            observacao: `OS cancelada: ${motivo}`,
            dados: { dataCancelamento: new Date(), motivoCancelamento: motivo, statusRetornoId: null },
        });
    });
    return detalhe;
}
