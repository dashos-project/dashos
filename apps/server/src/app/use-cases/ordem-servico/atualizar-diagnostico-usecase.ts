import { PrazoForaDoDiagnosticoError } from "../../errors/ordem-servico-errors.js";
import { atualizarPrazoOs } from "./shared/atualizar-prazo.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface IAtualizarDiagnosticoRequest {
    id: string;
    usuarioId: string;
    laudoTecnico?: string | null | undefined;
    observacoesTecnicas?: string | null | undefined;
    prazoAcordado?: Date | null | undefined;
}

// laudo técnico (campo ods_diagnostico), observações técnicas e, na OS com orçamento, o prazo de entrega do serviço
export async function atualizarDiagnosticoUseCase({
    id, usuarioId, laudoTecnico, observacoesTecnicas, prazoAcordado,
}: IAtualizarDiagnosticoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (prazoAcordado !== undefined) {
            if (!contexto.exigeOrcamento) throw new PrazoForaDoDiagnosticoError();
            await atualizarPrazoOs(tx, contexto, prazoAcordado, usuarioId);
        }

        const alterados: string[] = [];
        const data: { diagnostico?: string | null; observacoesTecnicas?: string | null; dtAtualizacao: Date } = {
            dtAtualizacao: new Date(),
        };

        if (laudoTecnico !== undefined && laudoTecnico !== contexto.os.diagnostico) {
            data.diagnostico = laudoTecnico;
            alterados.push("laudo técnico");
        }
        if (observacoesTecnicas !== undefined && observacoesTecnicas !== contexto.os.observacoesTecnicas) {
            data.observacoesTecnicas = observacoesTecnicas;
            alterados.push("observações técnicas");
        }
        if (alterados.length === 0) return;

        await tx.ordemServico.update({ where: { id }, data });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "diagnostico_atualizado",
            observacao: `Atualizado: ${alterados.join(" e ")}.`,
        });
    });
    return detalhe;
}
