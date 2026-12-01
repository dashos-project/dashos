import { adicionarProdutoVendaUseCase } from "../produto-venda/adicionar-produto-venda-usecase.js";
import { garantirTotalCobreRecebido, recalcularTotaisVenda } from "./shared/calcular-totais.js";
import { garantirSemPagamentos } from "./shared/carregar-venda.js";
import { executarEmVenda } from "./shared/executar-em-venda.js";
import { codigoVenda } from "./shared/numerar-venda.js";

interface IAdicionarProdutoRequest {
    id: string;
    usuarioId: string;
    produtoId: string;
    quantidade: number;
    valorUnitario?: number | undefined;
}

// adiciona um produto à venda aberta — avulsa ou da OS — (baixa o estoque na hora) e recalcula os totais
export async function adicionarProdutoUseCase({ id, usuarioId, ...produto }: IAdicionarProdutoRequest) {
    const { detalhe } = await executarEmVenda(id, async (tx, { venda, valorOs, os }) => {
        // venda da OS pode ter recebido sinal antes da etapa Pagamento: aceita alterações que mantenham o total >= recebido
        if (!os) await garantirSemPagamentos(tx, id);
        await adicionarProdutoVendaUseCase(tx, {
            vendaId: id,
            codigoVenda: codigoVenda(venda.numero),
            usuarioId,
            ...produto,
        });
        const { valorTotal } = await recalcularTotaisVenda(tx, id, venda.descontoTotal, valorOs);
        if (os) await garantirTotalCobreRecebido(tx, id, valorTotal);
    });
    return detalhe;
}