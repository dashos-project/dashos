// Regras PURAS do fluxo de OS (sem banco), para serem testáveis isoladamente.
// Os IDs de status NUNCA são presumidos: o status é resolvido pelo NOME (normalizado)
// dentro do tipo de OS, usando os registros de tb_status_os.

export type Etapa =
    | "aberta" | "diagnostico" | "aprovacao" | "reaprovacao" | "aguardando_execucao" | "execucao"
    | "pagamento" | "entrega" | "finalizado" | "cancelado";

// "Iniciar manutenção" não tem status próprio: é um evento registrado no histórico dentro de "Em execução".
export const EVENTO_MANUTENCAO_INICIADA = "manutencao_iniciada";
// aprovação de uma proposta que alterou um escopo já aprovado: o trabalho volta a aguardar o início da execução,
// então a manutenção iniciada antes dela deixa de valer.
export const EVENTO_REAPROVACAO_APROVADA = "reaprovacao_aprovada";
// aprovação de uma proposta sem itens incluídos (remoções ou ajustes de valor): a OS retoma a etapa de origem e a
// manutenção já iniciada continua valendo.
export const EVENTO_REAPROVACAO_APROVADA_RETORNO = "reaprovacao_aprovada_retorno";

const ALIASES: Record<Etapa, string[]> = {
    aberta: ["os aberta", "aberta"],
    diagnostico: ["em diagnostico", "diagnostico"],
    aprovacao: ["ag aprovacao", "aguardando aprovacao"],
    // aprovação excepcional da OS sem orçamento (o tipo não possui "Ag. Aprovação")
    reaprovacao: ["ag reaprovacao", "aguardando reaprovacao"],
    aguardando_execucao: ["ag execucao", "aguardando execucao"],
    execucao: ["em execucao", "execucao"],
    pagamento: ["pagamento", "aguardando pagamento"],
    entrega: ["ag entrega", "aguardando entrega"],
    finalizado: ["finalizado", "os finalizada", "finalizada"],
    cancelado: ["cancelado", "cancelada", "os cancelada"],
};

export function normalizarNome(nome: string): string {
    return nome
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

export function etapaDoNome(nome: string): Etapa | null {
    const normalizado = normalizarNome(nome);
    for (const [etapa, nomes] of Object.entries(ALIASES) as [Etapa, string[]][]) {
        if (nomes.includes(normalizado)) return etapa;
    }
    return null;
}

const FLUXO_SEM_ORCAMENTO: Etapa[] = ["aberta", "execucao", "pagamento", "entrega", "finalizado"];
const FLUXO_COM_ORCAMENTO: Etapa[] = [
    "aberta", "diagnostico", "aprovacao", "aguardando_execucao", "execucao", "pagamento", "entrega", "finalizado",
];

export function fluxoDoTipo(exigeOrcamento: boolean): Etapa[] {
    return exigeOrcamento ? FLUXO_COM_ORCAMENTO : FLUXO_SEM_ORCAMENTO;
}

export function etapaEncerrada(etapa: Etapa): boolean {
    return etapa === "finalizado" || etapa === "cancelado";
}

export function proximaEtapa(exigeOrcamento: boolean, etapa: Etapa): Etapa | null {
    const fluxo = fluxoDoTipo(exigeOrcamento);
    const indice = fluxo.indexOf(etapa);
    return indice >= 0 ? (fluxo[indice + 1] ?? null) : null;
}

/** Transição válida pelas regras de negócio (a tabela de transições do banco é checada à parte). */
export function transicaoPermitida(exigeOrcamento: boolean, de: Etapa, para: Etapa): boolean {
    if (etapaEncerrada(de)) return false;
    if (para === "cancelado") return true;
    return proximaEtapa(exigeOrcamento, de) === para;
}

/** Etapa em que a OS aguarda a decisão do cliente sobre uma proposta. */
export function etapaDeAprovacao(exigeOrcamento: boolean): Etapa {
    return exigeOrcamento ? "aprovacao" : "reaprovacao";
}

/** Etapas operacionais posteriores à definição do escopo: alterá-lo com impacto exige nova aprovação do cliente. */
export function etapaPosAprovacao(exigeOrcamento: boolean, etapa: Etapa): boolean {
    return exigeOrcamento
        ? etapa === "aguardando_execucao" || etapa === "execucao" || etapa === "pagamento" || etapa === "entrega"
        : etapa === "execucao" || etapa === "pagamento" || etapa === "entrega";
}

export interface EstadoDoEscopo {
    exigeOrcamento: boolean;
    etapa: Etapa;
    statusRetornoId: number | null;   // preenchido durante um ciclo de reaprovação
    valorAprovado: unknown;           // ods_valor_aprovado (nulo quando nunca houve aprovação)
}

/** Ciclo de reaprovação em andamento: a OS saiu de uma etapa operacional e aguarda a decisão do cliente. */
export function emCicloDeReaprovacao(e: EstadoDoEscopo): boolean {
    return e.statusRetornoId !== null && e.etapa === etapaDeAprovacao(e.exigeOrcamento);
}

/**
 * O escopo da OS já foi acordado com o cliente: incluir itens cobrados, ou remover itens do escopo, exige nova
 * aprovação. Na OS com orçamento isso vale depois da aprovação; na OS sem orçamento, a partir da execução (o escopo
 * foi definido na abertura) e, depois de uma reaprovação aprovada, também na OS aberta.
 */
export function escopoTravado(e: EstadoDoEscopo): boolean {
    if (emCicloDeReaprovacao(e)) return true;
    if (etapaPosAprovacao(e.exigeOrcamento, e.etapa)) return true;
    return !e.exigeOrcamento && e.etapa === "aberta" && e.valorAprovado !== null && e.valorAprovado !== undefined;
}

/** Etapa em que a OS continua após a aprovação de uma proposta que alterou o escopo já aprovado. */
export function etapaAposReaprovacao(exigeOrcamento: boolean): Etapa {
    return exigeOrcamento ? "aguardando_execucao" : "aberta";
}

/**
 * Etapa após a aprovação de uma proposta do ciclo de reaprovação. Com itens incluídos (serviço ou peça, que precisam
 * ser executados ou instalados), a execução volta a ser iniciada; sem inclusões, a OS retoma a etapa de origem.
 */
export function etapaAposReaprovacaoAprovada(exigeOrcamento: boolean, possuiInclusoes: boolean, retorno: Etapa | null): Etapa {
    if (possuiInclusoes || retorno === null) return etapaAposReaprovacao(exigeOrcamento);
    return retorno;
}

/**
 * Transições do ciclo de reaprovação, fora da sequência linear do fluxo:
 * - etapa operacional → aguardando aprovação (alteração de itens com impacto no escopo aprovado);
 * - aprovação → etapa seguinte à reaprovação (nova proposta aprovada);
 * - aprovação → etapa operacional de origem (recusa com continuidade do escopo anterior, ou alteração desfeita).
 */
export function transicaoReaprovacaoPermitida(exigeOrcamento: boolean, de: Etapa, para: Etapa, retorno: Etapa | null): boolean {
    const aprovacao = etapaDeAprovacao(exigeOrcamento);
    if (para === aprovacao) {
        return etapaPosAprovacao(exigeOrcamento, de) || (!exigeOrcamento && de === "aberta");
    }
    if (de !== aprovacao) return false;
    return para === etapaAposReaprovacao(exigeOrcamento) || (retorno !== null && para === retorno);
}

/**
 * Etapas em que serviços/peças podem ser alterados.
 * - Sem orçamento: aberta, em execução, pagamento, entrega e a reaprovação excepcional.
 * - Com orçamento: todas as etapas ativas. Depois da aprovação, uma alteração com impacto no valor ou no escopo
 *   aprovado devolve a OS para Ag. Aprovação (ver reaprovacao.ts).
 */
export function itensEditaveis(exigeOrcamento: boolean, etapa: Etapa): boolean {
    return exigeOrcamento
        ? etapa === "aberta" || etapa === "diagnostico" || etapa === "aprovacao" || etapaPosAprovacao(true, etapa)
        : etapa === "aberta" || etapa === "reaprovacao" || etapaPosAprovacao(false, etapa);
}

/**
 * Etapas em que a OS recebe pagamentos (o registro não muda o status).
 * - Sem orçamento: os valores são conhecidos desde a abertura.
 * - Com orçamento: só depois da aprovação (antes disso o valor do reparo ainda não foi aceito).
 */
export function etapaAceitaPagamento(exigeOrcamento: boolean, etapa: Etapa): boolean {
    return exigeOrcamento
        ? etapa === "aguardando_execucao" || etapa === "execucao" || etapa === "pagamento"
        : etapa === "aberta" || etapa === "execucao" || etapa === "pagamento";
}

/** A manutenção vale para o ciclo de execução atual: uma reaprovação aprovada exige iniciá-la novamente. */
export function manutencaoIniciadaNoCiclo(historico: { evento: string; dtAlteracao: Date }[]): boolean {
    let inicioCiclo = 0;
    for (const h of historico) {
        if (h.evento === EVENTO_REAPROVACAO_APROVADA) inicioCiclo = Math.max(inicioCiclo, h.dtAlteracao.getTime());
    }
    return historico.some((h) => h.evento === EVENTO_MANUTENCAO_INICIADA && h.dtAlteracao.getTime() > inicioCiclo);
}

export function codigoOs(numero: number): string {
    return `OS-${String(numero).padStart(6, "0")}`;
}

export interface EstadoParaAcoes {
    etapa: Etapa;
    exigeOrcamento: boolean;
    situacaoOrcamento: string | null;
    manutencaoIniciada: boolean;
    possuiServicos: boolean;
    possuiSaldo: boolean;      // ainda há valor a receber (OS + produtos da venda)
    possuiValor: boolean;      // a OS tem valor a cobrar
    // ciclo de reaprovação (alteração de um escopo já aprovado)
    emReaprovacao: boolean;
    propostaRecusada: boolean; // a proposta vigente da reaprovação foi recusada pelo cliente
    viavelSemAdicionais: boolean | null; // avaliação técnica da proposta recusada
    possuiCredito: boolean;    // recebido acima do valor devido: há valor a devolver ao cliente
    possuiRecebimento: boolean; // há valor recebido (líquido de reembolsos) na venda da OS
}

/** Ações que o cliente da API (frontend) deve oferecer. A validação real é refeita em cada use case. */
export function acoesDisponiveis(e: EstadoParaAcoes): string[] {
    if (etapaEncerrada(e.etapa)) return ["imprimir"];

    const acoes = ["cancelar", "associar_tecnico", "atualizar_diagnostico", "imprimir"];
    if (itensEditaveis(e.exigeOrcamento, e.etapa)) {
        acoes.push("adicionar_servico", "atualizar_servico", "remover_servico", "adicionar_peca", "remover_peca");
    }

    if (e.possuiSaldo && etapaAceitaPagamento(e.exigeOrcamento, e.etapa)) acoes.push("registrar_pagamento");

    const aprovacao = etapaDeAprovacao(e.exigeOrcamento);
    if (e.etapa === aprovacao && e.emReaprovacao && e.propostaRecusada) {
        acoes.push("avaliar_viabilidade");
        if (e.viavelSemAdicionais === true) acoes.push("manter_proposta_anterior");
    }
    // devolução do excedente (proposta menor que o já recebido) ou, após a recusa, antes de concluir o cancelamento
    if (e.possuiCredito || (e.etapa === aprovacao && e.propostaRecusada && e.possuiRecebimento)) {
        acoes.push("registrar_reembolso");
    }

    switch (e.etapa) {
        case "aberta":
            acoes.push(e.exigeOrcamento ? "iniciar_diagnostico" : "iniciar_execucao");
            break;
        case "diagnostico":
            if (e.possuiServicos) acoes.push("enviar_proposta");
            break;
        case "aprovacao":
        case "reaprovacao":
            acoes.push("reenviar_proposta", "editar_orcamento");
            if (e.situacaoOrcamento === "enviado") acoes.push("aprovar_orcamento", "recusar_orcamento");
            break;
        case "aguardando_execucao":
            acoes.push("iniciar_execucao");
            break;
        case "execucao":
            acoes.push(e.manutencaoIniciada ? "marcar_pronto" : "iniciar_manutencao");
            break;
        case "pagamento":
            // quitada: a conferência libera a entrega sem gerar um novo recebimento
            if (!e.possuiSaldo && e.possuiValor && !e.possuiCredito) acoes.push("confirmar_pagamento");
            break;
        case "entrega":
            if (!e.possuiCredito) acoes.push("entregar");
            break;
        default:
            break;
    }
    return acoes;
}
