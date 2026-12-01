import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { SemReaprovacaoEmAndamentoError } from "../../../errors/ordem-servico-errors.js";
import { removerPecaOsUseCase } from "../../peca-por-os/remover-peca-os-usecase.js";
import { estadoDoEscopo, etapaDeRetorno, type IContextoOs } from "./carregar-contexto.js";
import { emCicloDeReaprovacao, escopoTravado, etapaDeAprovacao } from "./fluxo-status.js";
import { mudarStatus } from "./mudar-status.js";
import { propostasDoCiclo, SITUACAO_PROPOSTA, substituirPropostaEnviada, ultimaPropostaAprovada } from "./propostas.js";
import { registrarHistorico } from "./registrar-historico.js";
import { SITUACAO_ITEM, SITUACOES_PENDENTES } from "./situacao-item.js";

// Ciclo de reaprovação: alteração de serviços/peças que muda o valor ou o escopo já acordado com o cliente.
// A OS vai para a etapa de aprovação do seu tipo guardando a etapa de origem (ods_status_retorno); os itens alterados
// ficam pendentes até a decisão do cliente, sem perder o escopo aprovado, o diagnóstico, a execução ou os pagamentos.

export function itensExigemReaprovacao(contexto: IContextoOs): boolean {
    return escopoTravado(estadoDoEscopo(contexto));
}

export function cicloDeReaprovacaoAtivo(contexto: IContextoOs): boolean {
    return emCicloDeReaprovacao(estadoDoEscopo(contexto));
}

export function garantirCicloDeReaprovacao(contexto: IContextoOs) {
    if (!cicloDeReaprovacaoAtivo(contexto)) throw new SemReaprovacaoEmAndamentoError();
}

export async function contarItensPendentes(tx: Prisma.TransactionClient, osId: string) {
    const servicos = await tx.itemServicoOs.count({ where: { osId, situacao: { in: SITUACOES_PENDENTES } } });
    const pecas = await tx.pecaPorOs.count({ where: { osId, situacao: { in: SITUACOES_PENDENTES } } });
    return servicos + pecas;
}

// dados de aprovação restaurados quando o ciclo termina sem nova aprovação (alteração desfeita ou escopo mantido)
async function aprovacaoAnterior(tx: Prisma.TransactionClient, contexto: IContextoOs): Promise<Prisma.OrdemServicoUncheckedUpdateManyInput> {
    if (contexto.exigeOrcamento) return { situacaoOrcamento: "aprovado", aprovado: true };
    // OS sem orçamento: o valor de referência só existe se uma reaprovação anterior foi aprovada
    const anterior = await ultimaPropostaAprovada(tx, contexto.os.id);
    return anterior
        ? { situacaoOrcamento: "aprovado", aprovado: true, valorAprovado: anterior.valorTotal }
        : { situacaoOrcamento: null, aprovado: false, valorAprovado: null };
}

async function iniciarReaprovacao(tx: Prisma.TransactionClient, contexto: IContextoOs, usuarioId: string) {
    await mudarStatus(tx, {
        contexto,
        para: etapaDeAprovacao(contexto.exigeOrcamento),
        usuarioId,
        reaprovacao: true,
        observacao: `Alteração de serviços/peças aguardando nova aprovação do cliente (etapa anterior: ${contexto.os.statusOs.nome}).`,
        dados: {
            statusRetornoId: contexto.os.statusOsId,
            situacaoOrcamento: "pendente",
            aprovado: false,
            // valor de referência do escopo acordado; na OS sem orçamento é o valor antes desta alteração
            valorAprovado: contexto.os.valorAprovado ?? contexto.os.valorTotal,
        },
    });
}

/** Encerra o ciclo sem nova aprovação: a OS volta à etapa de origem com o escopo anterior. */
export async function retornarEtapaAnterior(
    tx: Prisma.TransactionClient,
    contexto: IContextoOs,
    usuarioId: string,
    observacao: string,
) {
    const retorno = etapaDeRetorno(contexto);
    if (!retorno) throw new SemReaprovacaoEmAndamentoError();
    await substituirPropostaEnviada(tx, contexto.os.id);
    await mudarStatus(tx, {
        contexto,
        para: retorno,
        usuarioId,
        reaprovacao: true,
        observacao,
        dados: { statusRetornoId: null, ...(await aprovacaoAnterior(tx, contexto)) },
    });
}

/**
 * Chamada após cada alteração de itens com o escopo travado. Com itens pendentes, a OS entra (ou permanece) na etapa
 * de aprovação e a proposta enviada deixa de valer. Sem pendências (o usuário desfez a alteração), a OS volta à
 * etapa de origem, exceto se o cliente já recusou uma proposta deste ciclo: aí a continuidade do escopo anterior
 * passa pela avaliação técnica (manter proposta anterior).
 */
export async function sincronizarReaprovacao(tx: Prisma.TransactionClient, contexto: IContextoOs, usuarioId: string) {
    const pendentes = await contarItensPendentes(tx, contexto.os.id);

    if (!cicloDeReaprovacaoAtivo(contexto)) {
        if (pendentes > 0) await iniciarReaprovacao(tx, contexto, usuarioId);
        return;
    }

    const ciclo = await propostasDoCiclo(tx, contexto.os.id);
    if (pendentes === 0 && !ciclo.some((p) => p.situacao === SITUACAO_PROPOSTA.recusada)) {
        await retornarEtapaAnterior(tx, contexto, usuarioId, "Alterações desfeitas; a OS retomou a etapa anterior com o escopo aprovado.");
        return;
    }

    await substituirPropostaEnviada(tx, contexto.os.id);
    if (contexto.os.situacaoOrcamento !== "pendente") {
        await tx.ordemServico.update({
            where: { id: contexto.os.id },
            data: { situacaoOrcamento: "pendente", aprovado: false, dataAprovacao: null, dtAtualizacao: new Date() },
        });
        await registrarHistorico(tx, {
            osId: contexto.os.id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "orcamento_editado",
            observacao: "Proposta alterada; é necessário enviar a nova versão ao cliente.",
        });
    }
}

/** Nova proposta aprovada: inclusões passam a vigentes e remoções são efetivadas (peças baixadas voltam ao estoque). */
export async function consolidarItensPendentes(tx: Prisma.TransactionClient, contexto: IContextoOs, usuarioId: string) {
    const osId = contexto.os.id;
    await tx.itemServicoOs.updateMany({ where: { osId, situacao: SITUACAO_ITEM.inclusaoPendente }, data: { situacao: SITUACAO_ITEM.vigente } });
    await tx.itemServicoOs.deleteMany({ where: { osId, situacao: SITUACAO_ITEM.remocaoPendente } });
    await tx.pecaPorOs.updateMany({ where: { osId, situacao: SITUACAO_ITEM.inclusaoPendente }, data: { situacao: SITUACAO_ITEM.vigente } });

    const removidas = await tx.pecaPorOs.findMany({ where: { osId, situacao: SITUACAO_ITEM.remocaoPendente }, select: { id: true } });
    for (const linha of removidas) {
        await removerPecaOsUseCase(tx, { osId, codigoOs: contexto.os.codigo, usuarioId, linhaId: linha.id });
    }
}

/** Escopo anterior mantido: inclusões recusadas são descartadas e remoções recusadas voltam a vigentes. */
export async function descartarItensPendentes(tx: Prisma.TransactionClient, contexto: IContextoOs, usuarioId: string) {
    const osId = contexto.os.id;
    await tx.itemServicoOs.deleteMany({ where: { osId, situacao: SITUACAO_ITEM.inclusaoPendente } });
    await tx.itemServicoOs.updateMany({ where: { osId, situacao: SITUACAO_ITEM.remocaoPendente }, data: { situacao: SITUACAO_ITEM.vigente } });
    await tx.pecaPorOs.updateMany({ where: { osId, situacao: SITUACAO_ITEM.remocaoPendente }, data: { situacao: SITUACAO_ITEM.vigente } });

    const incluidas = await tx.pecaPorOs.findMany({ where: { osId, situacao: SITUACAO_ITEM.inclusaoPendente }, select: { id: true } });
    for (const linha of incluidas) {
        await removerPecaOsUseCase(tx, { osId, codigoOs: contexto.os.codigo, usuarioId, linhaId: linha.id });
    }
}
