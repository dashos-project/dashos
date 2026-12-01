import type { OrdemServico, Prisma, StatusOs } from "../../../../lib/prisma/generated/prisma/client.js";
import {
    OrdemServicoNaoEncontradaError,
    OsEncerradaError,
    StatusOsDesconhecidoError,
    StatusOsNaoConfiguradoError,
} from "../../../errors/ordem-servico-errors.js";
import { etapaDoNome, etapaEncerrada, type Etapa } from "./fluxo-status.js";

export interface IContextoOs {
    os: OrdemServico & { statusOs: StatusOs };
    statuses: StatusOs[];          // todos os status do tipo da OS
    etapa: Etapa;                  // etapa do status atual
    exigeOrcamento: boolean;       // o tipo de OS possui a etapa "Ag. Aprovação"
}

// mapa etapa → status (registro real do banco) para um tipo de OS.
// em caso de nomes duplicados, vale a menor ordemFluxo.
export function mapaDeEtapas(statuses: StatusOs[]): Map<Etapa, StatusOs> {
    const ordenados = [...statuses].sort((a, b) => (a.ordemFluxo ?? 999) - (b.ordemFluxo ?? 999) || a.id - b.id);
    const mapa = new Map<Etapa, StatusOs>();
    for (const status of ordenados) {
        const etapa = etapaDoNome(status.nome);
        if (etapa && !mapa.has(etapa)) mapa.set(etapa, status);
    }
    return mapa;
}

export function tipoExigeOrcamento(statuses: StatusOs[]): boolean {
    return mapaDeEtapas(statuses).has("aprovacao");
}

export function statusDaEtapa(statuses: StatusOs[], etapa: Etapa): StatusOs {
    const status = mapaDeEtapas(statuses).get(etapa);
    if (!status) throw new StatusOsNaoConfiguradoError(etapa);
    return status;
}

export async function statusDoTipo(tx: Prisma.TransactionClient, tipoOsId: number): Promise<StatusOs[]> {
    return tx.statusOs.findMany({ where: { tipoOsId } });
}

// carrega a OS com o status atual e o fluxo do seu tipo.
// `bloquear` faz SELECT ... FOR UPDATE na linha da OS: operações concorrentes sobre a mesma OS
// passam a ser serializadas (evita totais/histórico duplicados ou inconsistentes).
export async function carregarContexto(
    tx: Prisma.TransactionClient,
    id: string,
    bloquear = false,
): Promise<IContextoOs> {
    if (bloquear) {
        await tx.$queryRaw`SELECT 1 FROM tb_ordem_servico WHERE ods_id = ${id}::uuid FOR UPDATE`;
    }
    const os = await tx.ordemServico.findUnique({ where: { id }, include: { statusOs: true } });
    if (!os) throw new OrdemServicoNaoEncontradaError();

    const statuses = await statusDoTipo(tx, os.statusOs.tipoOsId);
    const etapa = etapaDoNome(os.statusOs.nome);
    if (!etapa) throw new StatusOsDesconhecidoError(os.statusOs.nome);

    return { os, statuses, etapa, exigeOrcamento: tipoExigeOrcamento(statuses) };
}

// etapa de origem guardada no início de um ciclo de reaprovação (ods_status_retorno)
export function etapaDeRetorno(contexto: IContextoOs): Etapa | null {
    const status = contexto.statuses.find((s) => s.id === contexto.os.statusRetornoId);
    return status ? etapaDoNome(status.nome) : null;
}

export function estadoDoEscopo(contexto: IContextoOs) {
    return {
        exigeOrcamento: contexto.exigeOrcamento,
        etapa: contexto.etapa,
        statusRetornoId: contexto.os.statusRetornoId,
        valorAprovado: contexto.os.valorAprovado,
    };
}

// OS encerrada = finalizada, cancelada (pelo nome do status OU pelos dados de cancelamento)
// ou em status marcado como terminal. Não depende só de sos_terminal porque "Cancelado" está
// cadastrado com sos_terminal = FALSE.
export function osEncerrada(contexto: IContextoOs): boolean {
    return etapaEncerrada(contexto.etapa) || contexto.os.dataCancelamento !== null || contexto.os.statusOs.terminal;
}

export function garantirOsAtiva(contexto: IContextoOs): void {
    if (osEncerrada(contexto)) throw new OsEncerradaError();
}
