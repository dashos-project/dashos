import type { Prisma, Venda } from "../../../../lib/prisma/generated/prisma/client.js";
import { estornarEstoqueVendaUseCase } from "../../produto-venda/estornar-estoque-venda-usecase.js";
import { codigoVenda } from "./numerar-venda.js";

// cancela a venda na transação de quem chama: devolve os produtos ao estoque e grava os dados do
// cancelamento. As regras de quem pode cancelar ficam no use case de origem (venda ou OS).
export async function cancelarVenda(tx: Prisma.TransactionClient, venda: Venda, usuarioId: string, motivo: string) {
    await estornarEstoqueVendaUseCase(tx, {
        vendaId: venda.id,
        codigoVenda: codigoVenda(venda.numero),
        usuarioId,
        motivo: "cancelamento da venda",
    });
    await tx.venda.update({
        where: { id: venda.id },
        data: {
            status: "cancelada",
            dataCancelamento: new Date(),
            motivoCancelamento: motivo,
            dtAtualizacao: new Date(),
        },
    });
}
