import { prisma } from "../../../lib/prisma/prisma.js";
import { VendaSemItensError } from "../../errors/venda-errors.js";
import { carregarContexto, garantirOsAtiva } from "../ordem-servico/shared/carregar-contexto.js";
import { recalcularTotaisVenda, saldoDaVenda, valorPagoDaVenda } from "./shared/calcular-totais.js";
import { carregarVenda } from "./shared/carregar-venda.js";
import { executarEmVenda } from "./shared/executar-em-venda.js";
import { montarDetalheVenda } from "./shared/montar-detalhe-venda.js";
import { registrarPagamentosNaVenda, registroJaGravado, type IDadosPagamento } from "./shared/registrar-pagamento.js";
import { receberPagamentosDaOs } from "./shared/venda-da-os.js";

interface IRegistrarPagamentoRequest extends IDadosPagamento {
    id: string;
    usuarioId: string;
}

// recebimentos pela tela da venda. Venda de OS segue exatamente as regras da OS (mesma função de
// recebimento); venda avulsa aceita pagamentos parciais e é finalizada ao quitar o saldo.
export async function registrarPagamentoUseCase({ id, usuarioId, ...dados }: IRegistrarPagamentoRequest) {
    const { osId } = await carregarVenda(prisma, id);
    if (osId) {
        await prisma.$transaction(
            async (tx) => {
                const contexto = await carregarContexto(tx, osId, true);
                garantirOsAtiva(contexto);
                await receberPagamentosDaOs(tx, { contexto, usuarioId, ...dados });
            },
            { timeout: 20_000, maxWait: 10_000 },
        );
        return montarDetalheVenda(id);
    }

    // reenvio de um registro que já quitou (e finalizou) a venda: devolve o estado atual sem erro
    if (await registroJaGravado(prisma, id, dados.chaveIdempotencia)) return montarDetalheVenda(id);

    const { detalhe } = await executarEmVenda(id, async (tx, { venda }) => {
        if (await registroJaGravado(tx, id, dados.chaveIdempotencia)) return;
        const produtos = await tx.produtoVenda.count({ where: { vendaId: id } });
        if (venda.valorTotal.lte(0) || produtos === 0) throw new VendaSemItensError();

        const { valorTotal } = await recalcularTotaisVenda(tx, id, venda.descontoTotal);
        const pagoAntes = await valorPagoDaVenda(tx, id);
        await registrarPagamentosNaVenda(tx, {
            vendaId: id,
            saldo: saldoDaVenda(valorTotal, pagoAntes),
            ...dados,
            finalizarAoQuitar: true,
        });
    });
    return detalhe;
}
