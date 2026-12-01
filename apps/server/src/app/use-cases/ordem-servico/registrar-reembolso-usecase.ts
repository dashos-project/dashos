import { dinheiro } from "../../../lib/utils/dinheiro.js";
import {
    ReembolsoExcedeLimiteError,
    ReembolsoNaoAutorizadoError,
    SemValorAReembolsarError,
} from "../../errors/ordem-servico-errors.js";
import { creditoDaVenda, valorPagoDaVenda } from "../venda/shared/calcular-totais.js";
import { codigoVenda } from "../venda/shared/numerar-venda.js";
import { registrarReembolsoNaVenda } from "../venda/shared/reembolso.js";
import { valorDevido } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { etapaDeAprovacao } from "./shared/fluxo-status.js";
import { SITUACAO_PROPOSTA, ultimaProposta } from "./shared/propostas.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface IRegistrarReembolsoRequest {
    id: string;
    usuarioId: string;
    perfilNome: string | undefined;
    formaPagamentoId: number;
    valor: number;
    motivo: string;
}

// Devolução ao cliente (somente Admin), registrada à parte na venda da OS. Limites:
// - crédito: o recebido acima do valor devido (ex.: nova proposta aprovada com valor menor);
// - após a recusa de uma proposta (cancelamento em apuração): até o total recebido, conforme a apuração do Admin.
// Os pagamentos originais nunca são editados; o recebido passa a ser o líquido de reembolsos.
export async function registrarReembolsoUseCase({ id, usuarioId, perfilNome, formaPagamentoId, valor, motivo }: IRegistrarReembolsoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (perfilNome !== "Admin") throw new ReembolsoNaoAutorizadoError();

        const venda = await tx.venda.findFirst({ where: { osId: id, tipo: "O", status: "aberta" } });
        if (!venda) throw new SemValorAReembolsarError();

        const recebido = await valorPagoDaVenda(tx, venda.id);
        const proposta = await ultimaProposta(tx, id);
        const aposRecusa = contexto.etapa === etapaDeAprovacao(contexto.exigeOrcamento)
            && proposta?.situacao === SITUACAO_PROPOSTA.recusada
            && proposta.decisaoRecusa === null;
        const limite = aposRecusa ? recebido : creditoDaVenda(venda.valorTotal, recebido);
        if (limite.lte(0)) throw new SemValorAReembolsarError();

        const montante = dinheiro(valor);
        if (montante.gt(limite)) throw new ReembolsoExcedeLimiteError(limite.toFixed(2));

        const reembolso = await registrarReembolsoNaVenda(tx, {
            vendaId: venda.id,
            osId: id,
            formaPagamentoId,
            valor: montante,
            motivo,
            usuarioId,
        });

        // a parte do recebido que quita a OS nunca passa do valor devido
        const liquido = dinheiro(recebido.minus(montante));
        const devido = valorDevido(contexto.os, contexto.exigeOrcamento);
        await tx.ordemServico.update({
            where: { id },
            data: { valorPago: liquido.lt(devido) ? liquido : devido, dtAtualizacao: new Date() },
        });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "reembolso_registrado",
            observacao: `Reembolso de R$ ${montante.toFixed(2)} (${reembolso.formaPagamento.nome}) na ${codigoVenda(venda.numero)}: ${motivo}`,
        });
    });
    return detalhe;
}
