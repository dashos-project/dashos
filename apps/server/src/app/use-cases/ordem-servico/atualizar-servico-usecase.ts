import { dinheiro } from "../../../lib/utils/dinheiro.js";
import { AlteracaoItemAprovadoError, ServicoNaOsNaoEncontradoError } from "../../errors/ordem-servico-errors.js";
import { aposAlterarItens } from "./shared/calcular-totais.js";
import { itensExigemReaprovacao } from "./shared/reaprovacao.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { garantirItensEditaveis } from "./shared/validacoes.js";

interface IAtualizarServicoRequest {
    id: string;
    itemId: string;
    usuarioId: string;
    descricao?: string | null | undefined;
    valorUni?: number | undefined;
    quantidade?: number | undefined;
}

// ajusta valor/quantidade/descrição de um serviço da OS (também é como se "edita o orçamento")
export async function atualizarServicoUseCase({
    id, itemId, usuarioId, descricao, valorUni, quantidade,
}: IAtualizarServicoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        garantirItensEditaveis(contexto);

        const item = await tx.itemServicoOs.findFirst({
            where: { id: itemId, osId: id },
            include: { tipoServico: true },
        });
        if (!item) throw new ServicoNaOsNaoEncontradoError();
        // no escopo já acordado, só uma inclusão ainda pendente de aprovação pode ter valor/quantidade ajustados
        if (itensExigemReaprovacao(contexto) && item.situacao !== SITUACAO_ITEM.inclusaoPendente) {
            throw new AlteracaoItemAprovadoError();
        }

        const novoUnitario = valorUni !== undefined ? dinheiro(valorUni) : item.valorUni;
        const novaQuantidade = quantidade ?? item.quantidade;

        await tx.itemServicoOs.update({
            where: { id: itemId },
            data: {
                ...(descricao !== undefined ? { descricao } : {}),
                valorUni: novoUnitario,
                quantidade: novaQuantidade,
                valorTotal: dinheiro(dinheiro(novoUnitario).times(novaQuantidade)),
            },
        });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "servico_alterado",
            observacao: `${item.tipoServico.nome}: ${item.quantidade} x R$ ${item.valorUni.toFixed(2)} → ${novaQuantidade} x R$ ${dinheiro(novoUnitario).toFixed(2)}.`,
        });
        await aposAlterarItens(tx, contexto, usuarioId);
    });
    return detalhe;
}
