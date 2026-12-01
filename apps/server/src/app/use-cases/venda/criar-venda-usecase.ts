import { prisma } from "../../../lib/prisma/prisma.js";
import { dinheiro } from "../../../lib/utils/dinheiro.js";
import { ClienteNaoEncontradoError } from "../../errors/cliente-errors.js";
import { ClienteInativoError } from "../../errors/venda-errors.js";
import { adicionarProdutoVendaUseCase } from "../produto-venda/adicionar-produto-venda-usecase.js";
import { recalcularTotaisVenda } from "./shared/calcular-totais.js";
import { montarDetalheVenda } from "./shared/montar-detalhe-venda.js";
import { codigoVenda, proximoNumeroVenda } from "./shared/numerar-venda.js";

export interface IProdutoEntrada {
    produtoId: string;
    quantidade: number;
    valorUnitario?: number | undefined; // omitido → preço de venda do produto
}

interface ICriarVendaRequest {
    usuarioId: string;
    clienteId?: string | null | undefined; // venda de balcão pode não ter cliente
    observacoes?: string | null | undefined;
    descontoTotal?: number | undefined;
    produtos: IProdutoEntrada[];
}

// cria uma venda AVULSA (tipo "A") aberta. Tudo em UMA transação: numeração, venda, produtos,
// baixa de estoque e totais. Se qualquer produto falhar (ex.: estoque insuficiente) nada é gravado.
export async function criarVendaUseCase({ usuarioId, clienteId, observacoes, descontoTotal, produtos }: ICriarVendaRequest) {
    const id = await prisma.$transaction(async (tx) => {
        if (clienteId) {
            const cliente = await tx.cliente.findUnique({ where: { id: clienteId } });
            if (!cliente) throw new ClienteNaoEncontradoError();
            if (!cliente.ativo) throw new ClienteInativoError();
        }

        const numero = await proximoNumeroVenda(tx);
        const venda = await tx.venda.create({
            data: {
                usuarioId,
                clienteId: clienteId ?? null,
                numero,
                tipo: "A",
                status: "aberta",
                observacoes: observacoes ?? null,
            },
            select: { id: true },
        });

        for (const produto of produtos) {
            await adicionarProdutoVendaUseCase(tx, {
                vendaId: venda.id,
                codigoVenda: codigoVenda(numero),
                usuarioId,
                ...produto,
            });
        }
        await recalcularTotaisVenda(tx, venda.id, dinheiro(descontoTotal ?? 0));
        return venda.id;
    }, { timeout: 20_000, maxWait: 10_000 });

    return montarDetalheVenda(id);
}
