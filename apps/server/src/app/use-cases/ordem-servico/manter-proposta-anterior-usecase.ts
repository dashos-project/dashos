import {
    ContinuidadeInviavelError,
    DecisaoRecusaJaRegistradaError,
    DecisaoRecusaNaoAutorizadaError,
    PropostaNaoRecusadaError,
    ViabilidadeNaoAvaliadaError,
} from "../../errors/ordem-servico-errors.js";
import { recalcularTotais } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { registrarDecisaoRecusa, SITUACAO_PROPOSTA, ultimaProposta } from "./shared/propostas.js";
import { descartarItensPendentes, garantirCicloDeReaprovacao, retornarEtapaAnterior } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface IManterPropostaAnteriorRequest {
    id: string;
    usuarioId: string;
    perfilNome: string | undefined;
    observacao?: string | undefined;
}

// Recusa da reaprovação com continuidade do escopo e do valor aprovados anteriormente (decisão do Admin). Os itens
// recusados são descartados sem cobrança, a proposta original e os pagamentos são preservados e a OS retoma a etapa
// operacional de onde saiu. Exige a confirmação técnica de que o serviço continua viável sem os itens recusados.
export async function manterPropostaAnteriorUseCase({ id, usuarioId, perfilNome, observacao }: IManterPropostaAnteriorRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (perfilNome !== "Admin") throw new DecisaoRecusaNaoAutorizadaError();
        garantirCicloDeReaprovacao(contexto);

        const proposta = await ultimaProposta(tx, id);
        if (!proposta || proposta.situacao !== SITUACAO_PROPOSTA.recusada) throw new PropostaNaoRecusadaError();
        if (proposta.decisaoRecusa !== null) throw new DecisaoRecusaJaRegistradaError();
        if (proposta.viavelSemAdicionais === null) throw new ViabilidadeNaoAvaliadaError();
        if (!proposta.viavelSemAdicionais) throw new ContinuidadeInviavelError();

        await descartarItensPendentes(tx, contexto, usuarioId);
        const { valorTotal } = await recalcularTotais(tx, id);
        await registrarDecisaoRecusa(tx, proposta.id, "manter_anterior", observacao?.trim() || null);
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "proposta_anterior_mantida",
            observacao: `Recusa da proposta v${proposta.versao}: mantido o escopo aprovado anteriormente (R$ ${valorTotal.toFixed(2)}); itens recusados descartados sem cobrança.`
                + (observacao?.trim() ? ` ${observacao.trim()}` : ""),
        });
        await retornarEtapaAnterior(tx, contexto, usuarioId, "Escopo aprovado anteriormente mantido; a OS retomou a etapa operacional.");
    });
    return detalhe;
}
