import { prisma } from "../../../lib/prisma/prisma.js";
import { dinheiro } from "../../../lib/utils/dinheiro.js";
import {
    AtualizarPrecoCustoEmSaidaError,
    AtualizarPrecoCustoSemCustoError,
    DataAnteriorAoCadastroError,
    FornecedorNaoEncontradoError,
} from "../../errors/movimentacao-estoque-errors.js";
import { aplicarMovimentacao, type IItemEstoque } from "./shared/item-estoque.js";
import { incluirRelacionamentos } from "./shared/incluir-relacionamentos.js";
import { carregarTipoManual } from "./shared/tipo-movimentacao.js";

interface IRegistrarMovimentacaoRequest {
    usuarioId: string;
    tipoMovimentacaoId: number;
    item: IItemEstoque;
    quantidade: number;
    custoUnitario?: number | undefined;      // omitido → preço de custo atual do item
    atualizarPrecoCusto?: boolean | undefined; // só em entrada: grava custoUnitario como novo preço de custo
    fornecedorId?: string | null | undefined;
    obs?: string | null | undefined;
    dtMovimentacao?: Date | undefined;        // omitida → agora; a data futura é recusada no controller
}

function startOfDay(data: Date): Date {
    const inicio = new Date(data);
    inicio.setHours(0, 0, 0, 0);
    return inicio;
}

// lançamento manual (compra, ajuste, perda...). O estoque inicial é lançado no cadastro do item. Movimentações de OS/venda são
// geradas pelos próprios módulos. Registro e saldo do item mudam na mesma transação; a movimentação
// é imutável — correções são feitas com um lançamento no sentido oposto.
export async function registrarMovimentacaoUseCase({
    usuarioId, tipoMovimentacaoId, item, quantidade, custoUnitario, atualizarPrecoCusto, fornecedorId, obs, dtMovimentacao,
}: IRegistrarMovimentacaoRequest) {
    const movimentacao = await prisma.$transaction(async (tx) => {
        const { sentido } = await carregarTipoManual(tx, tipoMovimentacaoId);

        if (atualizarPrecoCusto) {
            if (sentido === "S") throw new AtualizarPrecoCustoEmSaidaError();
            if (custoUnitario === undefined) throw new AtualizarPrecoCustoSemCustoError();
        }

        if (fornecedorId) {
            const fornecedor = await tx.fornecedor.findUnique({ where: { id: fornecedorId } });
            if (!fornecedor) throw new FornecedorNaoEncontradoError();
        }

        const custoInformado = custoUnitario === undefined ? undefined : dinheiro(custoUnitario);
        const { anterior } = await aplicarMovimentacao(tx, {
            item,
            sentido,
            quantidade,
            precoCusto: atualizarPrecoCusto ? custoInformado : undefined,
        });

        // a data retroativa só posiciona o lançamento no histórico: o saldo é sempre o atual
        if (dtMovimentacao && dtMovimentacao < startOfDay(anterior.dtCriacao)) throw new DataAnteriorAoCadastroError();

        const custo = custoInformado ?? (anterior.precoCusto === null ? null : dinheiro(anterior.precoCusto));
        return tx.movimentacaoEstoque.create({
            data: {
                tipoMovimentacaoId,
                ...(item.tipoItem === "peca" ? { pecaId: item.id } : { produtoId: item.id }),
                fornecedorId: fornecedorId ?? null,
                usuarioId,
                quantidade,
                custoUnitario: custo,
                custoTotal: custo ? dinheiro(custo.times(quantidade)) : 0,
                obs: obs ?? null,
                ...(dtMovimentacao ? { dtMovimentacao } : {}),
            },
            include: incluirRelacionamentos,
        });
    }, { timeout: 20_000, maxWait: 10_000 });

    return { movimentacao };
}
