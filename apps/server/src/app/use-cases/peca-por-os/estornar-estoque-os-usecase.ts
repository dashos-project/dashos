import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { estornarLinha } from "./shared/movimentar-linha.js";

interface IEstornarEstoqueOsRequest {
    osId: string;
    codigoOs: string;
    usuarioId: string;
    motivo: string;
}

// devolve ao estoque tudo que já foi baixado (cancelamento da OS). As linhas permanecem na OS.
export async function estornarEstoqueOsUseCase(
    tx: Prisma.TransactionClient,
    { osId, codigoOs, usuarioId, motivo }: IEstornarEstoqueOsRequest,
) {
    const linhas = await tx.pecaPorOs.findMany({ where: { osId, estoqueBaixado: true } });
    for (const linha of linhas) await estornarLinha(tx, linha, usuarioId, codigoOs, motivo);
}
