import { PecaNaOsNaoEncontradaError } from "../../errors/peca-por-os-errors.js";
import { RemocaoJaSolicitadaError } from "../../errors/ordem-servico-errors.js";
import { removerPecaOsUseCase } from "../peca-por-os/remover-peca-os-usecase.js";
import { aposAlterarItens } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { itensExigemReaprovacao } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";
import { garantirItensEditaveis } from "./shared/validacoes.js";

interface IRemoverPecaRequest {
    id: string;
    linhaId: string;
    usuarioId: string;
}

// Com o escopo já acordado, a remoção de uma peça cobrada fica pendente de aprovação do cliente (a peça continua no
// escopo aprovado até a decisão). Peças sem cobrança e inclusões ainda pendentes saem direto da OS.
export async function removerPecaUseCase({ id, linhaId, usuarioId }: IRemoverPecaRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        garantirItensEditaveis(contexto);

        const atual = await tx.pecaPorOs.findFirst({ where: { id: linhaId, osId: id }, include: { peca: true } });
        if (!atual) throw new PecaNaOsNaoEncontradaError();
        if (atual.situacao === SITUACAO_ITEM.remocaoPendente) throw new RemocaoJaSolicitadaError();

        const removerDireto = !itensExigemReaprovacao(contexto)
            || atual.situacao === SITUACAO_ITEM.inclusaoPendente
            || !atual.cobrado;

        if (removerDireto) {
            // se a peça já saiu do estoque, o módulo de peças devolve antes de remover a linha
            const linha = await removerPecaOsUseCase(tx, { osId: id, codigoOs: contexto.os.codigo, usuarioId, linhaId });
            await registrarHistorico(tx, {
                osId: id,
                statusOsId: contexto.os.statusOsId,
                usuarioId,
                evento: "peca_removida",
                observacao: atual.situacao === SITUACAO_ITEM.inclusaoPendente
                    ? `${linha.peca.nome}: inclusão pendente desfeita.`
                    : `${linha.peca.nome} removida (${linha.qtd.toString()} un.).`,
            });
        } else {
            await tx.pecaPorOs.update({ where: { id: linhaId }, data: { situacao: SITUACAO_ITEM.remocaoPendente } });
            await registrarHistorico(tx, {
                osId: id,
                statusOsId: contexto.os.statusOsId,
                usuarioId,
                evento: "peca_remocao_solicitada",
                observacao: `${atual.peca.nome}: remoção aguardando aprovação do cliente (${atual.qtd.toString()} x R$ ${atual.valUniCobrado.toFixed(2)}).`,
            });
        }
        await aposAlterarItens(tx, contexto, usuarioId);
    });
    return detalhe;
}
