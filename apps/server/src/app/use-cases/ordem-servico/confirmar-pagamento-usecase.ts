import { AcaoNaoPermitidaNoStatusError, CreditoADevolverError, OsNaoQuitadaError, VendaDaOsEmAbertoError } from "../../errors/ordem-servico-errors.js";
import { creditoDaVenda, saldoDaVenda, valorPagoDaVenda } from "../venda/shared/calcular-totais.js";
import { codigoVenda } from "../venda/shared/numerar-venda.js";
import { saldoAPagar, valorDevido } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { mudarStatus } from "./shared/mudar-status.js";

interface IConfirmarPagamentoRequest {
    id: string;
    usuarioId: string;
}

// Pagamento → Ag. Entrega: conferência financeira da OS já quitada (OS e produtos da venda).
// Não grava pagamento; com saldo pendente a transição é recusada.
export async function confirmarPagamentoUseCase({ id, usuarioId }: IConfirmarPagamentoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (contexto.etapa !== "pagamento") {
            throw new AcaoNaoPermitidaNoStatusError("confirmar pagamento", contexto.os.statusOs.nome);
        }
        const saldo = saldoAPagar(valorDevido(contexto.os, contexto.exigeOrcamento), contexto.os.valorPago);
        if (!saldo.isZero()) throw new OsNaoQuitadaError(saldo.toFixed(2));

        const venda = await tx.venda.findFirst({ where: { osId: id, status: "aberta" } });
        if (venda) {
            const pagoVenda = await valorPagoDaVenda(tx, venda.id);
            const saldoVenda = saldoDaVenda(venda.valorTotal, pagoVenda);
            if (!saldoVenda.isZero()) throw new VendaDaOsEmAbertoError(codigoVenda(venda.numero), saldoVenda.toFixed(2));
            // recebido acima do devido (nova proposta de menor valor): a devolução precisa ser registrada antes
            const credito = creditoDaVenda(venda.valorTotal, pagoVenda);
            if (credito.gt(0)) throw new CreditoADevolverError(credito.toFixed(2));
        }

        await mudarStatus(tx, {
            contexto,
            para: "entrega",
            usuarioId,
            observacao: "Pagamento conferido; equipamento aguardando entrega ao cliente.",
        });
    });
    return detalhe;
}
