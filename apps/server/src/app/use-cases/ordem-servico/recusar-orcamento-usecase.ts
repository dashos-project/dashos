import {
    AcaoNaoPermitidaNoStatusError,
    FluxoSemOrcamentoError,
    PropostaNaoEnviadaError,
} from "../../errors/ordem-servico-errors.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { etapaDeAprovacao } from "./shared/fluxo-status.js";
import { decidirPropostaEnviada, SITUACAO_PROPOSTA } from "./shared/propostas.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface IRecusarOrcamentoRequest {
    id: string;
    usuarioId: string;
    motivo: string;
}

// registra a recusa. A OS permanece aguardando aprovação: é possível editar o orçamento e reenviar a proposta, ou
// cancelar a OS; numa reaprovação também é possível manter a proposta aprovada anteriormente, se o técnico
// confirmar que ela continua viável sem os itens recusados. Nenhum item ou pagamento é alterado pela recusa.
export async function recusarOrcamentoUseCase({ id, usuarioId, motivo }: IRecusarOrcamentoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        const aprovacao = etapaDeAprovacao(contexto.exigeOrcamento);
        if (!contexto.exigeOrcamento && contexto.etapa !== aprovacao) throw new FluxoSemOrcamentoError();
        if (contexto.etapa !== aprovacao) {
            throw new AcaoNaoPermitidaNoStatusError("recusar orçamento", contexto.os.statusOs.nome);
        }
        if (contexto.os.situacaoOrcamento !== "enviado") throw new PropostaNaoEnviadaError();

        await tx.ordemServico.update({
            where: { id },
            data: { situacaoOrcamento: "recusado", aprovado: false, dataAprovacao: null, dtAtualizacao: new Date() },
        });
        await decidirPropostaEnviada(tx, id, { situacao: SITUACAO_PROPOSTA.recusada, usuarioId, motivoRecusa: motivo });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "orcamento_recusado",
            observacao: motivo,
        });
    });
    return detalhe;
}
