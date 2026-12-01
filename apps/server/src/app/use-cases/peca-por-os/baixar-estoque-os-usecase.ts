import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { SITUACAO_ITEM } from "../ordem-servico/shared/situacao-item.js";
import { baixarLinha } from "./shared/movimentar-linha.js";

interface IBaixarEstoqueOsRequest {
    osId: string;
    codigoOs: string;
    usuarioId: string;
}

// baixa todas as linhas vigentes ainda não baixadas (OS entrando em execução / orçamento aprovado).
// Inclusões pendentes de aprovação do cliente não saem do estoque.
export async function baixarEstoqueOsUseCase(
    tx: Prisma.TransactionClient,
    { osId, codigoOs, usuarioId }: IBaixarEstoqueOsRequest,
) {
    const linhas = await tx.pecaPorOs.findMany({ where: { osId, estoqueBaixado: false, situacao: SITUACAO_ITEM.vigente }, orderBy: { dtRegistro: "asc" } });
    for (const linha of linhas) await baixarLinha(tx, linha, usuarioId, codigoOs);
}
