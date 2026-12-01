import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";

interface IRegistrarHistoricoRequest {
    osId: string;
    statusOsId: number;
    usuarioId: string;
    evento: string;
    observacao?: string | null | undefined;
}

// registra um evento no histórico da OS (mudança de status ou outro evento relevante)
export async function registrarHistorico(tx: Prisma.TransactionClient, dados: IRegistrarHistoricoRequest) {
    return tx.historicoStatusOs.create({
        data: {
            osId: dados.osId,
            statusOsId: dados.statusOsId,
            usuarioId: dados.usuarioId,
            evento: dados.evento,
            observacao: dados.observacao ?? null,
        },
    });
}
