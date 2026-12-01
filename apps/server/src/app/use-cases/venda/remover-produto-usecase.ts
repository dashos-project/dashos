import { removerProdutoVendaUseCase } from "../produto-venda/remover-produto-venda-usecase.js";
import { garantirTotalCobreRecebido, recalcularTotaisVenda } from "./shared/calcular-totais.js";
import { garantirSemPagamentos } from "./shared/carregar-venda.js";
import { executarEmVenda } from "./shared/executar-em-venda.js";
import { codigoVenda } from "./shared/numerar-venda.js";

interface IRemoverProdutoRequest {
    id: string;
    linhaId: string;
    usuarioId: string;
}

// remove o produto da venda (devolve ao estoque) e recalcula os totais com o desconto vigente
export async function removerProdutoUseCase({ id, linhaId, usuarioId }: IRemoverProdutoRequest) {
    const { detalhe } = await executarEmVenda(id, async (tx, { venda, valorOs, os }) => {
        // venda da OS pode ter recebido sinal antes da etapa Pagamento: aceita alterações que mantenham o total >= recebido
        if (!os) await garantirSemPagamentos(tx, id);
        await removerProdutoVendaUseCase(tx, {
            vendaId: id,
            codigoVenda: codigoVenda(venda.numero),
            usuarioId,
            linhaId,
        });
        const { valorTotal } = await recalcularTotaisVenda(tx, id, venda.descontoTotal, valorOs);
        if (os) await garantirTotalCobreRecebido(tx, id, valorTotal);
    });
    return detalhe;
}
