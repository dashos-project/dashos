import { executarEmOs } from "./shared/executar-em-os.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { validarTecnico } from "./shared/validacoes.js";

interface IAssociarTecnicoRequest {
    id: string;
    usuarioId: string;
    tecnicoId: string;
}

export async function associarTecnicoUseCase({ id, usuarioId, tecnicoId }: IAssociarTecnicoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (contexto.os.tecnicoId === tecnicoId) return; // idempotente: não duplica histórico

        const tecnico = await validarTecnico(tx, tecnicoId);
        await tx.ordemServico.update({ where: { id }, data: { tecnicoId, dtAtualizacao: new Date() } });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "tecnico_associado",
            observacao: `Técnico responsável: ${tecnico.nomeCompleto}.`,
        });
    });
    return detalhe;
}
