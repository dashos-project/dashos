import { dinheiro } from "../../../lib/utils/dinheiro.js";
import { garantirTotalCobreRecebido, recalcularTotaisVenda } from "./shared/calcular-totais.js";
import { garantirSemPagamentos } from "./shared/carregar-venda.js";
import { executarEmVenda } from "./shared/executar-em-venda.js";

interface IAplicarDescontoRequest {
    id: string;
    descontoTotal: number; // valor em reais (0 remove o desconto)
}

// define o desconto total da venda; incide só sobre os produtos e precisa ser menor que o subtotal deles
export async function aplicarDescontoUseCase({ id, descontoTotal }: IAplicarDescontoRequest) {
    const { detalhe } = await executarEmVenda(id, async (tx, { valorOs, os }) => {
        // venda da OS pode ter recebido sinal antes da etapa Pagamento: aceita alterações que mantenham o total >= recebido
        if (!os) await garantirSemPagamentos(tx, id);
        const { valorTotal } = await recalcularTotaisVenda(tx, id, dinheiro(descontoTotal), valorOs);
        if (os) await garantirTotalCobreRecebido(tx, id, valorTotal);
    });
    return detalhe;
}
