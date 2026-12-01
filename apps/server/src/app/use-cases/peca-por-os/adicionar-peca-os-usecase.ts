import type { Peca, Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../lib/utils/dinheiro.js";
import { PecaInativaError, PecaNaoEncontradaError } from "../../errors/peca-errors.js";
import {
    JustificativaCobrancaPecaError,
    QuantidadePecaInvalidaError,
    ValorCobradoPecaInvalidoError,
    ValorPecaNaoInformadoError,
} from "../../errors/peca-por-os-errors.js";
import { SITUACAO_ITEM, type SituacaoItem } from "../ordem-servico/shared/situacao-item.js";
import { baixarLinha } from "./shared/movimentar-linha.js";

export interface ICobrancaPecaEntrada {
    cobrar: boolean;                    // false: a peça entra na OS sem alterar o valor
    valorUnitario?: number | undefined; // omitido → preço de venda da peça
    justificativa?: string | null | undefined;
}

// valor cobrado da peça: o preço de venda cadastrado ou um valor informado. Um valor informado manualmente
// (sem preço cadastrado, ou diferente dele) exige justificativa. Sem cobrança, o valor unitário é zero.
export function definirCobrancaPeca(peca: Peca, { cobrar, valorUnitario, justificativa }: ICobrancaPecaEntrada) {
    const texto = justificativa?.trim() || null;
    if (!cobrar) return { cobrado: false, valorUnitario: dinheiro(0), justificativa: texto };

    const base = valorUnitario ?? (peca.precoVenda !== null ? peca.precoVenda.toString() : undefined);
    if (base === undefined) throw new ValorPecaNaoInformadoError(peca.nome);
    const valor = dinheiro(base);
    if (valor.lte(0)) throw new ValorCobradoPecaInvalidoError(peca.nome);

    const informadoManualmente = valorUnitario !== undefined && (peca.precoVenda === null || !dinheiro(peca.precoVenda).equals(valor));
    if (informadoManualmente && !texto) throw new JustificativaCobrancaPecaError(peca.nome);
    return { cobrado: true, valorUnitario: valor, justificativa: texto };
}

export async function carregarPecaAtiva(tx: Prisma.TransactionClient, pecaId: string) {
    const peca = await tx.peca.findUnique({ where: { id: pecaId } });
    if (!peca) throw new PecaNaoEncontradaError();
    if (!peca.ativo) throw new PecaInativaError();
    return peca;
}

interface IAdicionarPecaOsRequest extends ICobrancaPecaEntrada {
    osId: string;
    codigoOs: string;
    usuarioId: string;
    pecaId: string;
    quantidade: number;
    baixarEstoque: boolean;              // true quando a peça já é usada na etapa atual da OS
    situacao?: SituacaoItem | undefined; // inclusão pendente de aprovação do cliente (padrão: vigente)
}

// grava a linha em tb_peca_por_os (valor cobrado, custo e total calculados no servidor) e, se pedido,
// já baixa o estoque da peça. Roda dentro da transação da OS (quem chama trava a OS, valida a etapa e as duplicidades).
export async function adicionarPecaOsUseCase(
    tx: Prisma.TransactionClient,
    { osId, codigoOs, usuarioId, pecaId, quantidade, baixarEstoque, situacao = SITUACAO_ITEM.vigente, ...cobranca }: IAdicionarPecaOsRequest,
) {
    if (!Number.isInteger(quantidade) || quantidade <= 0) throw new QuantidadePecaInvalidaError();

    const peca = await carregarPecaAtiva(tx, pecaId);
    const { cobrado, valorUnitario, justificativa } = definirCobrancaPeca(peca, cobranca);

    const linha = await tx.pecaPorOs.create({
        data: {
            osId,
            pecaId,
            qtd: quantidade,
            valUniCusto: peca.precoCusto,
            valUniCobrado: valorUnitario,
            valorTotal: dinheiro(valorUnitario.times(quantidade)),
            cobrado,
            justificativa,
            situacao,
        },
    });
    if (baixarEstoque) await baixarLinha(tx, linha, usuarioId, codigoOs);

    return { linha, peca, valorUnitario, cobrado };
}
