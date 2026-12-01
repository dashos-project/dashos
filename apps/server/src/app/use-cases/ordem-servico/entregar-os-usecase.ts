import {
    AcaoNaoPermitidaNoStatusError,
    CreditoADevolverError,
    OsNaoQuitadaError,
    VendaDaOsEmAbertoError,
} from "../../errors/ordem-servico-errors.js";
import { creditoDaVenda, saldoDaVenda, valorPagoDaVenda } from "../venda/shared/calcular-totais.js";
import { codigoVenda } from "../venda/shared/numerar-venda.js";
import { saldoAPagar, valorDevido } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { mudarStatus } from "./shared/mudar-status.js";

interface IEntregarOsRequest {
    id: string;
    usuarioId: string;
}

// Ag. Entrega → Finalizado. Só entrega com a OS quitada (valorPago >= valor devido) E a venda da OS
// quitada (os produtos vendidos junto também precisam estar pagos).
export async function entregarOsUseCase({ id, usuarioId }: IEntregarOsRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (contexto.etapa !== "entrega") {
            throw new AcaoNaoPermitidaNoStatusError("entregar OS", contexto.os.statusOs.nome);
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
            // venda sem saldo ainda aberta (ex.: total zero): encerra junto com a OS
            await tx.venda.update({ where: { id: venda.id }, data: { status: "finalizada", dtAtualizacao: new Date() } });
        }

        await mudarStatus(tx, {
            contexto,
            para: "finalizado",
            usuarioId,
            observacao: "OS quitada e equipamento entregue ao cliente.",
            dados: { dataRetirada: new Date() },
        });
    });
    return detalhe;
}
