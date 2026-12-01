import { RemocaoJaSolicitadaError, ServicoNaOsNaoEncontradoError } from "../../errors/ordem-servico-errors.js";
import { aposAlterarItens } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { itensExigemReaprovacao } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";
import { garantirItensEditaveis } from "./shared/validacoes.js";

interface IRemoverServicoRequest {
    id: string;
    itemId: string;
    usuarioId: string;
}

// Com o escopo já acordado, remover um serviço vigente fica pendente de aprovação do cliente (o serviço continua no
// escopo aprovado até a decisão). Remover uma inclusão ainda pendente apenas a desfaz.
export async function removerServicoUseCase({ id, itemId, usuarioId }: IRemoverServicoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        garantirItensEditaveis(contexto);

        const item = await tx.itemServicoOs.findFirst({
            where: { id: itemId, osId: id },
            include: { tipoServico: true },
        });
        if (!item) throw new ServicoNaOsNaoEncontradoError();
        if (item.situacao === SITUACAO_ITEM.remocaoPendente) throw new RemocaoJaSolicitadaError();

        const descricao = `${item.quantidade} x R$ ${item.valorUni.toFixed(2)}`;
        if (!itensExigemReaprovacao(contexto) || item.situacao === SITUACAO_ITEM.inclusaoPendente) {
            await tx.itemServicoOs.delete({ where: { id: itemId } });
            await registrarHistorico(tx, {
                osId: id,
                statusOsId: contexto.os.statusOsId,
                usuarioId,
                evento: "servico_removido",
                observacao: item.situacao === SITUACAO_ITEM.inclusaoPendente
                    ? `${item.tipoServico.nome}: inclusão pendente desfeita.`
                    : `${item.tipoServico.nome} removido (${descricao}).`,
            });
        } else {
            await tx.itemServicoOs.update({ where: { id: itemId }, data: { situacao: SITUACAO_ITEM.remocaoPendente } });
            await registrarHistorico(tx, {
                osId: id,
                statusOsId: contexto.os.statusOsId,
                usuarioId,
                evento: "servico_remocao_solicitada",
                observacao: `${item.tipoServico.nome}: remoção aguardando aprovação do cliente (${descricao}).`,
            });
        }
        await aposAlterarItens(tx, contexto, usuarioId);
    });
    return detalhe;
}
