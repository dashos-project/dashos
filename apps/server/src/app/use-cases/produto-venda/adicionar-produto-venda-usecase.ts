import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../lib/utils/dinheiro.js";
import { ProdutoInativoError, ProdutoNaoEncontradoError } from "../../errors/produto-errors.js";
import {
    ProdutoJaNaVendaError,
    QuantidadeProdutoInvalidaError,
    ValorProdutoNaoInformadoError,
} from "../../errors/produto-venda-errors.js";
import { baixarLinha } from "./shared/movimentar-linha.js";

interface IAdicionarProdutoVendaRequest {
    vendaId: string;
    codigoVenda: string;
    usuarioId: string;
    produtoId: string;
    quantidade: number;
    valorUnitario?: number | undefined; // omitido → preço de venda do produto
}

// grava a linha em tb_produto_venda (total calculado no servidor) e baixa o estoque do produto na hora:
// toda linha de uma venda não cancelada já saiu do estoque. Roda dentro da transação da venda.
export async function adicionarProdutoVendaUseCase(
    tx: Prisma.TransactionClient,
    { vendaId, codigoVenda, usuarioId, produtoId, quantidade, valorUnitario }: IAdicionarProdutoVendaRequest,
) {
    if (!Number.isInteger(quantidade) || quantidade <= 0) throw new QuantidadeProdutoInvalidaError();

    const produto = await tx.produto.findUnique({ where: { id: produtoId } });
    if (!produto) throw new ProdutoNaoEncontradoError();
    if (!produto.ativo) throw new ProdutoInativoError();

    const jaNaVenda = await tx.produtoVenda.findFirst({ where: { vendaId, produtoId } });
    if (jaNaVenda) throw new ProdutoJaNaVendaError();

    const base = valorUnitario ?? (produto.precoVenda !== null ? produto.precoVenda.toString() : undefined);
    if (base === undefined) throw new ValorProdutoNaoInformadoError(produto.nome);
    const valorUni = dinheiro(base);

    const linha = await tx.produtoVenda.create({
        data: {
            vendaId,
            produtoId,
            quantidade,
            valorUni,
            valorTotal: dinheiro(valorUni.times(quantidade)),
        },
    });
    await baixarLinha(tx, linha, usuarioId, codigoVenda);

    return { linha, produto };
}
