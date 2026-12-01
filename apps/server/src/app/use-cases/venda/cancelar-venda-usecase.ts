import { CancelamentoVendaNaoPermitidoError } from "../../errors/venda-errors.js";
import { cancelarVenda } from "./shared/cancelar-venda.js";
import { executarEmVenda } from "./shared/executar-em-venda.js";

interface ICancelarVendaRequest {
    id: string;
    usuarioId: string;
    motivo: string;
}

// cancela a venda avulsa aberta devolvendo os produtos ao estoque. Venda com pagamento registrado
// não é cancelada (exige estorno financeiro, fora do escopo); venda de OS é cancelada pela OS.
export async function cancelarVendaUseCase({ id, usuarioId, motivo }: ICancelarVendaRequest) {
    const { detalhe } = await executarEmVenda(id, async (tx, { venda }) => {
        const pagamentos = await tx.pagamento.count({ where: { vendaId: id } });
        if (pagamentos > 0) {
            throw new CancelamentoVendaNaoPermitidoError("já existem pagamentos registrados nesta venda; faça o estorno antes.");
        }
        await cancelarVenda(tx, venda, usuarioId, motivo);
    }, { somenteAvulsa: true });
    return detalhe;
}
