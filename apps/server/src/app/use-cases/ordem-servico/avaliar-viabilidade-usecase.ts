import { DecisaoRecusaJaRegistradaError, PropostaNaoRecusadaError } from "../../errors/ordem-servico-errors.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { SITUACAO_PROPOSTA, ultimaProposta } from "./shared/propostas.js";
import { garantirCicloDeReaprovacao } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface IAvaliarViabilidadeRequest {
    id: string;
    usuarioId: string;
    viavel: boolean;
    justificativa: string;
}

// Avaliação técnica após a recusa de uma reaprovação: o serviço aprovado anteriormente pode ser executado com
// segurança sem os itens recusados? Só com resposta positiva a assistência pode manter a proposta anterior;
// caso contrário é preciso renegociar (nova versão) ou cancelar a OS.
export async function avaliarViabilidadeUseCase({ id, usuarioId, viavel, justificativa }: IAvaliarViabilidadeRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        garantirCicloDeReaprovacao(contexto);
        const proposta = await ultimaProposta(tx, id);
        if (!proposta || proposta.situacao !== SITUACAO_PROPOSTA.recusada) throw new PropostaNaoRecusadaError();
        if (proposta.decisaoRecusa !== null) throw new DecisaoRecusaJaRegistradaError();

        await tx.propostaOs.update({
            where: { id: proposta.id },
            data: {
                viavelSemAdicionais: viavel,
                viabilidadeJustificativa: justificativa,
                viabilidadePorId: usuarioId,
                dtViabilidade: new Date(),
            },
        });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "viabilidade_avaliada",
            observacao: `${viavel
                ? "Serviço aprovado anteriormente é viável sem os itens recusados"
                : "Itens recusados são indispensáveis ao serviço"} (proposta v${proposta.versao}): ${justificativa}`,
        });
    });
    return detalhe;
}
