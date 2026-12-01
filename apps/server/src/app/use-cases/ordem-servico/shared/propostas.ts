import type { Prisma, PropostaOs } from "../../../../lib/prisma/generated/prisma/client.js";

// Versões da proposta enviadas ao cliente (tb_proposta_os). Uma versão nunca é sobrescrita: alterações posteriores
// geram uma nova versão, e a anterior fica registrada com a sua situação e decisão.
export const SITUACAO_PROPOSTA = {
    enviada: "enviada",
    aprovada: "aprovada",
    recusada: "recusada",
    substituida: "substituida", // alterada (ou retirada) antes da decisão do cliente
} as const;

export type DecisaoRecusa = "reenviar" | "cancelar" | "manter_anterior";

export function ultimaProposta(tx: Prisma.TransactionClient, osId: string) {
    return tx.propostaOs.findFirst({ where: { osId }, orderBy: { versao: "desc" } });
}

export function ultimaPropostaAprovada(tx: Prisma.TransactionClient, osId: string) {
    return tx.propostaOs.findFirst({ where: { osId, situacao: SITUACAO_PROPOSTA.aprovada }, orderBy: { versao: "desc" } });
}

// início de um ciclo de decisão: a proposta aprovada ou a recusa em que a assistência manteve o escopo anterior
function encerraCiclo(proposta: Pick<PropostaOs, "situacao" | "decisaoRecusa">) {
    return proposta.situacao === SITUACAO_PROPOSTA.aprovada || proposta.decisaoRecusa === "manter_anterior";
}

/** Propostas do ciclo de decisão atual (posteriores à última aprovação ou continuidade do escopo anterior). */
export async function propostasDoCiclo(tx: Prisma.TransactionClient, osId: string) {
    const todas = await tx.propostaOs.findMany({ where: { osId }, orderBy: { versao: "asc" } });
    const ultimoEncerramento = todas.findLastIndex(encerraCiclo);
    return todas.slice(ultimoEncerramento + 1);
}

// serviços e peças congelados na versão (inclusive os de remoção pendente, identificados pela situação)
async function itensDaOs(tx: Prisma.TransactionClient, osId: string): Promise<Prisma.InputJsonObject> {
    const servicos = await tx.itemServicoOs.findMany({
        where: { osId },
        include: { tipoServico: { select: { nome: true } } },
        orderBy: { dataRegistro: "asc" },
    });
    const pecas = await tx.pecaPorOs.findMany({
        where: { osId },
        include: { peca: { select: { nome: true } } },
        orderBy: { dtRegistro: "asc" },
    });
    return {
        servicos: servicos.map((s) => ({
            tipoServicoId: s.tipoServicoId,
            nome: s.tipoServico.nome,
            quantidade: s.quantidade,
            valorUni: s.valorUni.toFixed(2),
            valorTotal: s.valorTotal.toFixed(2),
            situacao: s.situacao,
        })),
        pecas: pecas.map((p) => ({
            pecaId: p.pecaId,
            nome: p.peca.nome,
            quantidade: p.qtd.toString(),
            valorUni: p.valUniCobrado.toFixed(2),
            valorTotal: p.valorTotal.toFixed(2),
            cobrado: p.cobrado,
            justificativa: p.justificativa,
            situacao: p.situacao,
        })),
    };
}

/** Proposta enviada e ainda sem decisão deixa de valer quando os itens mudam. */
export async function substituirPropostaEnviada(tx: Prisma.TransactionClient, osId: string) {
    await tx.propostaOs.updateMany({
        where: { osId, situacao: SITUACAO_PROPOSTA.enviada },
        data: { situacao: SITUACAO_PROPOSTA.substituida },
    });
}

interface IRegistrarProposta {
    osId: string;
    usuarioId: string;
    canal: string;
    reaprovacao: boolean;
    valorAnterior: Prisma.Decimal | null;
    motivo: string | null;
}

/** Registra uma nova versão com os valores e itens atuais da OS (já recalculados no servidor). */
export async function registrarProposta(tx: Prisma.TransactionClient, dados: IRegistrarProposta) {
    await substituirPropostaEnviada(tx, dados.osId);
    const os = await tx.ordemServico.findUniqueOrThrow({
        where: { id: dados.osId },
        select: { valorServicos: true, valorPecas: true, valorTotal: true },
    });
    const anterior = await ultimaProposta(tx, dados.osId);

    return tx.propostaOs.create({
        data: {
            osId: dados.osId,
            versao: (anterior?.versao ?? 0) + 1,
            situacao: SITUACAO_PROPOSTA.enviada,
            reaprovacao: dados.reaprovacao,
            valorServicos: os.valorServicos,
            valorPecas: os.valorPecas,
            valorTotal: os.valorTotal,
            valorAnterior: dados.valorAnterior,
            itens: await itensDaOs(tx, dados.osId),
            motivo: dados.motivo,
            canal: dados.canal,
            enviadaPorId: dados.usuarioId,
        },
    });
}

interface IDecidirProposta {
    situacao: typeof SITUACAO_PROPOSTA.aprovada | typeof SITUACAO_PROPOSTA.recusada;
    usuarioId: string;
    motivoRecusa?: string | undefined;
}

/** Decisão do cliente sobre a versão enviada (a única que pode ser aprovada ou recusada). */
export async function decidirPropostaEnviada(tx: Prisma.TransactionClient, osId: string, dados: IDecidirProposta) {
    const proposta = await tx.propostaOs.findFirst({
        where: { osId, situacao: SITUACAO_PROPOSTA.enviada },
        orderBy: { versao: "desc" },
    });
    if (!proposta) return null;
    return tx.propostaOs.update({
        where: { id: proposta.id },
        data: {
            situacao: dados.situacao,
            dtDecisao: new Date(),
            decididaPorId: dados.usuarioId,
            motivoRecusa: dados.motivoRecusa ?? null,
        },
    });
}

/** Decisão da assistência após a recusa do cliente (reenviar, cancelar ou manter a proposta anterior). */
export async function registrarDecisaoRecusa(
    tx: Prisma.TransactionClient,
    propostaId: string,
    decisao: DecisaoRecusa,
    observacao: string | null,
) {
    await tx.propostaOs.update({
        where: { id: propostaId },
        data: { decisaoRecusa: decisao, decisaoObservacao: observacao, dtDecisaoRecusa: new Date() },
    });
}
