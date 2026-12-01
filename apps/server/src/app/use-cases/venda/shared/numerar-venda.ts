import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { AssistenciaNaoConfiguradaError } from "../../../errors/venda-errors.js";

export type TipoVenda = "A" | "O"; // A = avulsa | O = ligada a uma OS
export type StatusVenda = "aberta" | "finalizada" | "cancelada";

export function codigoVenda(numero: number): string {
    return `VD-${String(numero).padStart(6, "0")}`;
}

// numeração atômica pelo contador da assistência: o UPDATE trava a linha até o fim da transação
export async function proximoNumeroVenda(tx: Prisma.TransactionClient): Promise<number> {
    const assistencia = await tx.assistencia.findFirst({ select: { id: true } });
    if (!assistencia) throw new AssistenciaNaoConfiguradaError();
    const { proxNumeroVenda } = await tx.assistencia.update({
        where: { id: assistencia.id },
        data: { proxNumeroVenda: { increment: 1 }, dtAtualizacao: new Date() },
        select: { proxNumeroVenda: true },
    });
    return proxNumeroVenda - 1;
}
