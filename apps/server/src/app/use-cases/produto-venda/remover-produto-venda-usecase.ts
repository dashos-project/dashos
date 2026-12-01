import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { ProdutoNaVendaNaoEncontradoError } from "../../errors/produto-venda-errors.js";
import { estornarLinha } from "./shared/movimentar-linha.js";

interface IRemoverProdutoVendaRequest {
    vendaId: string;
    codigoVenda: string;
    usuarioId: string;
    linhaId: string;
}

// remove a linha da venda devolvendo a quantidade ao estoque do produto
export async function removerProdutoVendaUseCase(
    tx: Prisma.TransactionClient,
    { vendaId, codigoVenda, usuarioId, linhaId }: IRemoverProdutoVendaRequest,
) {
    const linha = await tx.produtoVenda.findFirst({ where: { id: linhaId, vendaId }, include: { produto: true } });
    if (!linha) throw new ProdutoNaVendaNaoEncontradoError();

    await estornarLinha(tx, linha, usuarioId, codigoVenda, "produto removido da venda");
    await tx.produtoVenda.delete({ where: { id: linhaId } });

    return linha;
}
