import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { ConflitoStatusError, TransicaoStatusInvalidaError } from "../../../errors/ordem-servico-errors.js";
import { etapaDeRetorno, statusDaEtapa, type IContextoOs } from "./carregar-contexto.js";
import { transicaoPermitida, transicaoReaprovacaoPermitida, type Etapa } from "./fluxo-status.js";
import { registrarHistorico } from "./registrar-historico.js";

interface IMudarStatusRequest {
    contexto: IContextoOs;
    para: Etapa;
    usuarioId: string;
    observacao?: string | null | undefined;
    // campos adicionais gravados na MESMA atualização atômica (ex.: dataConclusao)
    dados?: Prisma.OrdemServicoUncheckedUpdateManyInput | undefined;
    // transição do ciclo de reaprovação (fora da sequência linear), validada por transicaoReaprovacaoPermitida
    reaprovacao?: boolean | undefined;
}

// única porta de entrada para mudar o status de uma OS. Valida:
//  1) regra de negócio do fluxo do tipo (sem orçamento não passa por diagnóstico/aprovação);
//  2) tabela tb_transicao_status_os_permitida: se o TIPO de OS possui regras cadastradas, a tabela é
//     estrita (transição sem registro é recusada); se o tipo não tem nenhuma regra, vale só o fluxo
//     de negócio. O cancelamento é governado pela regra de negócio, não depende da tabela;
//  3) concorrência: a atualização só acontece se o status ainda for o lido (sem duplicar histórico).
export async function mudarStatus(
    tx: Prisma.TransactionClient,
    { contexto, para, usuarioId, observacao, dados, reaprovacao = false }: IMudarStatusRequest,
) {
    const atual = contexto.os.statusOs;
    const destino = statusDaEtapa(contexto.statuses, para);

    const permitida = reaprovacao
        ? transicaoReaprovacaoPermitida(contexto.exigeOrcamento, contexto.etapa, para, etapaDeRetorno(contexto))
        : transicaoPermitida(contexto.exigeOrcamento, contexto.etapa, para);
    if (!permitida) throw new TransicaoStatusInvalidaError(atual.nome, destino.nome);

    // como o cancelamento, o ciclo de reaprovação é governado pela regra de negócio, não pela tabela de transições
    if (para !== "cancelado" && !reaprovacao) {
        const regrasDoTipo = await tx.transicaoStatusOsPermitida.count({
            where: { statusDeId: { in: contexto.statuses.map((s) => s.id) } },
        });
        if (regrasDoTipo > 0) {
            const permitida = await tx.transicaoStatusOsPermitida.findUnique({
                where: { statusDeId_statusParaId: { statusDeId: atual.id, statusParaId: destino.id } },
            });
            if (!permitida) throw new TransicaoStatusInvalidaError(atual.nome, destino.nome);
        }
    }

    const atualizadas = await tx.ordemServico.updateMany({
        where: { id: contexto.os.id, statusOsId: atual.id },
        data: { ...(dados ?? {}), statusOsId: destino.id, dtAtualizacao: new Date() },
    });
    if (atualizadas.count !== 1) throw new ConflitoStatusError();

    await registrarHistorico(tx, {
        osId: contexto.os.id,
        statusOsId: destino.id,
        usuarioId,
        evento: "status",
        observacao: observacao ?? `${atual.nome} → ${destino.nome}`,
    });

    return destino;
}
