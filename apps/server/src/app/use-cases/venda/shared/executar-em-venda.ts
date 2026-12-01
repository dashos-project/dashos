import { prisma } from "../../../../lib/prisma/prisma.js";
import type { Prisma, Venda } from "../../../../lib/prisma/generated/prisma/client.js";
import { decimal } from "../../../../lib/utils/dinheiro.js";
import { AcaoNaoPermitidaNoStatusError } from "../../../errors/ordem-servico-errors.js";
import { valorDevido } from "../../ordem-servico/shared/calcular-totais.js";
import { carregarContexto, garantirOsAtiva, type IContextoOs } from "../../ordem-servico/shared/carregar-contexto.js";
import { carregarVenda, garantirVendaAberta, garantirVendaAvulsa } from "./carregar-venda.js";
import { montarDetalheVenda } from "./montar-detalhe-venda.js";

export interface IContextoVenda {
    venda: Venda;
    os: IContextoOs | null;   // contexto da OS quando a venda é de uma OS
    valorOs: Prisma.Decimal;  // valor devido da OS que compõe a venda (0 na avulsa)
}

interface IExecutarEmVendaOpcoes {
    // operações que não valem para venda de OS (ex.: cancelar, que é feito pela OS)
    somenteAvulsa?: boolean;
}

// executa uma operação de escrita sobre uma venda ABERTA em UMA transação e devolve o detalhe atualizado.
// venda de OS: trava a OS ANTES da venda (mesma ordem dos fluxos da OS, evita deadlock) e exige a OS na
// etapa Pagamento. Qualquer exceção desfaz tudo (produtos, estoque, totais, pagamentos, OS).
export async function executarEmVenda<T>(
    vendaId: string,
    operacao: (tx: Prisma.TransactionClient, contexto: IContextoVenda) => Promise<T>,
    opcoes: IExecutarEmVendaOpcoes = {},
) {
    const resultado = await prisma.$transaction(
        async (tx) => {
            const { osId } = await carregarVenda(tx, vendaId);
            const os = osId && !opcoes.somenteAvulsa ? await carregarContexto(tx, osId, true) : null;

            const venda = await carregarVenda(tx, vendaId, true);
            if (!os) garantirVendaAvulsa(venda);
            garantirVendaAberta(venda);

            if (os) {
                garantirOsAtiva(os);
                if (os.etapa !== "pagamento") {
                    throw new AcaoNaoPermitidaNoStatusError("alterar a venda da OS", os.os.statusOs.nome);
                }
            }
            const valorOs = os ? valorDevido(os.os, os.exigeOrcamento) : decimal(0);
            return operacao(tx, { venda, os, valorOs });
        },
        { timeout: 20_000, maxWait: 10_000 },
    );
    const detalhe = await montarDetalheVenda(vendaId);
    return { detalhe, resultado };
}
