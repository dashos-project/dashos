import { AcaoNaoPermitidaNoStatusError, FluxoSemOrcamentoError } from "../../errors/ordem-servico-errors.js";
import { garantirEstoqueDasPecas } from "./shared/estoque-pecas.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { mudarStatus } from "./shared/mudar-status.js";
import { garantirTecnico } from "./shared/validacoes.js";

interface IIniciarDiagnosticoRequest {
    id: string;
    usuarioId: string;
    tecnicoId?: string | undefined;
}

// OS Aberta → Em diagnóstico (somente OS com orçamento). Exige técnico responsável e estoque para as peças definidas.
export async function iniciarDiagnosticoUseCase({ id, usuarioId, tecnicoId }: IIniciarDiagnosticoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (!contexto.exigeOrcamento) throw new FluxoSemOrcamentoError();
        if (contexto.etapa !== "aberta") {
            throw new AcaoNaoPermitidaNoStatusError("iniciar diagnóstico", contexto.os.statusOs.nome);
        }

        await garantirTecnico(tx, contexto, usuarioId, tecnicoId);
        await garantirEstoqueDasPecas(tx, id);
        await mudarStatus(tx, { contexto, para: "diagnostico", usuarioId, observacao: "Diagnóstico iniciado." });
    });
    return detalhe;
}
