import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { EVENTO_MANUTENCAO_INICIADA, EVENTO_REAPROVACAO_APROVADA, manutencaoIniciadaNoCiclo } from "./fluxo-status.js";

// manutenção iniciada no ciclo de execução atual (uma reaprovação aprovada exige iniciá-la novamente)
export async function manutencaoIniciadaNaOs(tx: Prisma.TransactionClient, osId: string) {
    const eventos = await tx.historicoStatusOs.findMany({
        where: { osId, evento: { in: [EVENTO_MANUTENCAO_INICIADA, EVENTO_REAPROVACAO_APROVADA] } },
        select: { evento: true, dtAlteracao: true },
    });
    return manutencaoIniciadaNoCiclo(eventos);
}
