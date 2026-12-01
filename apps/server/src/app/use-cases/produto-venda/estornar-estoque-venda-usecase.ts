import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { estornarLinha } from "./shared/movimentar-linha.js";

interface IEstornarEstoqueVendaRequest {
    vendaId: string;
    codigoVenda: string;
    usuarioId: string;
    motivo: string;
}

// devolve ao estoque todos os produtos da venda (cancelamento). As linhas permanecem como histórico;
// a venda cancelada não aceita mais operações, então o estorno nunca é repetido.
export async function estornarEstoqueVendaUseCase(
    tx: Prisma.TransactionClient,
    { vendaId, codigoVenda, usuarioId, motivo }: IEstornarEstoqueVendaRequest,
) {
    const linhas = await tx.produtoVenda.findMany({ where: { vendaId } });
    for (const linha of linhas) await estornarLinha(tx, linha, usuarioId, codigoVenda, motivo);
}
