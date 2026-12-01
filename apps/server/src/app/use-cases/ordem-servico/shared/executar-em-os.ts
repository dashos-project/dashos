import { prisma } from "../../../../lib/prisma/prisma.js";
import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { carregarContexto, garantirOsAtiva, type IContextoOs } from "./carregar-contexto.js";
import { montarDetalheOs } from "./montar-detalhe-os.js";

interface IExecutarEmOsOpcoes {
    // por padrão operações em OS finalizada/cancelada são recusadas
    permitirEncerrada?: boolean;
}

// executa uma operação de escrita sobre a OS em UMA transação:
// trava a linha da OS (FOR UPDATE), recusa OS encerrada e, ao final, devolve o detalhe atualizado.
// qualquer exceção desfaz tudo (status, histórico, totais, estoque).
export async function executarEmOs<T>(
    osId: string,
    operacao: (tx: Prisma.TransactionClient, contexto: IContextoOs) => Promise<T>,
    opcoes: IExecutarEmOsOpcoes = {},
) {
    const resultado = await prisma.$transaction(
        async (tx) => {
            const contexto = await carregarContexto(tx, osId, true);
            if (!opcoes.permitirEncerrada) garantirOsAtiva(contexto);
            return operacao(tx, contexto);
        },
        { timeout: 20_000, maxWait: 10_000 },
    );
    const detalhe = await montarDetalheOs(osId);
    return { detalhe, resultado };
}
