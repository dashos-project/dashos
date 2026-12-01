import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { PecaNaOsNaoEncontradaError } from "../../errors/peca-por-os-errors.js";
import { estornarLinha } from "./shared/movimentar-linha.js";

interface IRemoverPecaOsRequest {
    osId: string;
    codigoOs: string;
    usuarioId: string;
    linhaId: string;
}

// remove a linha da OS; se a peça já saiu do estoque, devolve antes de apagar a linha
export async function removerPecaOsUseCase(
    tx: Prisma.TransactionClient,
    { osId, codigoOs, usuarioId, linhaId }: IRemoverPecaOsRequest,
) {
    const linha = await tx.pecaPorOs.findFirst({ where: { id: linhaId, osId }, include: { peca: true } });
    if (!linha) throw new PecaNaOsNaoEncontradaError();

    if (linha.estoqueBaixado) await estornarLinha(tx, linha, usuarioId, codigoOs, "peça removida da OS");
    await tx.pecaPorOs.delete({ where: { id: linhaId } });

    return linha;
}
