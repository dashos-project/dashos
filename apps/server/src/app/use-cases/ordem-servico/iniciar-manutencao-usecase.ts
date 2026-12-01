import { AcaoNaoPermitidaNoStatusError, ManutencaoJaIniciadaError } from "../../errors/ordem-servico-errors.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { EVENTO_MANUTENCAO_INICIADA } from "./shared/fluxo-status.js";
import { manutencaoIniciadaNaOs } from "./shared/manutencao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { garantirTecnico } from "./shared/validacoes.js";

interface IIniciarManutencaoRequest {
    id: string;
    usuarioId: string;
    tecnicoId?: string | undefined;
}

// "Iniciar manutenção" é uma AÇÃO dentro de "Em execução" (não existe status próprio): fica registrada
// no histórico e libera "Marcar como pronto". Exige técnico responsável.
export async function iniciarManutencaoUseCase({ id, usuarioId, tecnicoId }: IIniciarManutencaoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (contexto.etapa !== "execucao") {
            throw new AcaoNaoPermitidaNoStatusError("iniciar manutenção", contexto.os.statusOs.nome);
        }

        if (await manutencaoIniciadaNaOs(tx, id)) throw new ManutencaoJaIniciadaError();

        await garantirTecnico(tx, contexto, usuarioId, tecnicoId);
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: EVENTO_MANUTENCAO_INICIADA,
            observacao: "Manutenção iniciada.",
        });
    });
    return detalhe;
}
