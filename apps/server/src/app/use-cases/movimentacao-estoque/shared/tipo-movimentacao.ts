import type { Prisma, TipoMovimentacao } from "../../../../lib/prisma/generated/prisma/client.js";
import { normalizarNome } from "../../ordem-servico/shared/fluxo-status.js";
import {
    TipoEstoqueInicialManualError,
    TipoEstoqueInicialNaoConfiguradoError,
    TipoMovimentacaoAutomaticoError,
    TipoMovimentacaoNaoConfiguradoError,
    TipoMovimentacaoNaoEncontradoError,
} from "../../../errors/movimentacao-estoque-errors.js";

export type Sentido = "E" | "S";

// tipos cujo nome cita OS/venda são reservados aos lançamentos automáticos desses módulos
// (os lançamentos automáticos escolhem o tipo pelo mesmo critério de nome em tipoAutomaticoDoSentido)
const PADRAO_TIPO_AUTOMATICO = /\b(os|ordem|servico|conserto|manutencao|venda|vendas)\b/;

export type OrigemAutomatica = "os" | "venda";

const PADRAO_ORIGEM: Record<OrigemAutomatica, RegExp> = {
    os: /\b(os|ordem|servico|conserto|manutencao)\b/,
    venda: /\b(venda|vendas)\b/,
};

export function ehTipoAutomatico(nome: string): boolean {
    return PADRAO_TIPO_AUTOMATICO.test(normalizarNome(nome));
}

// o saldo de abertura é lançado só pelo cadastro do item (POST /pecas e /produtos), uma única vez
export function ehTipoEstoqueInicial(nome: string): boolean {
    return normalizarNome(nome) === "estoque inicial";
}

export function sentidoDoTipo(tipo: TipoMovimentacao): Sentido {
    return tipo.tipo.trim().toUpperCase() === "S" ? "S" : "E";
}

// carrega um tipo que pode ser usado em lançamento manual
export async function carregarTipoManual(tx: Prisma.TransactionClient, id: number) {
    const tipo = await tx.tipoMovimentacao.findUnique({ where: { id } });
    if (!tipo) throw new TipoMovimentacaoNaoEncontradoError();
    if (ehTipoAutomatico(tipo.nome)) throw new TipoMovimentacaoAutomaticoError(tipo.nome);
    if (ehTipoEstoqueInicial(tipo.nome)) throw new TipoEstoqueInicialManualError();
    return { tipo, sentido: sentidoDoTipo(tipo) };
}

// tipo usado nos lançamentos automáticos de OS/venda. tb_tipo_movimentacao NÃO tem id fixo: escolhe o
// primeiro do sentido cujo nome cite a origem; sem nenhum, usa o primeiro tipo do sentido
export async function tipoAutomaticoDoSentido(
    tx: Prisma.TransactionClient,
    sentido: Sentido,
    origem: OrigemAutomatica,
): Promise<number> {
    const tipos = await tx.tipoMovimentacao.findMany({ where: { tipo: sentido }, orderBy: { id: "asc" } });
    if (tipos.length === 0) throw new TipoMovimentacaoNaoConfiguradoError(sentido);
    const preferido = tipos.find((t) => PADRAO_ORIGEM[origem].test(normalizarNome(t.nome)));
    return (preferido ?? tipos[0]!).id;
}

export async function tipoEstoqueInicial(tx: Prisma.TransactionClient): Promise<number> {
    const tipos = await tx.tipoMovimentacao.findMany({ orderBy: { id: "asc" } });
    const tipo = tipos.find((t) => sentidoDoTipo(t) === "E" && ehTipoEstoqueInicial(t.nome));
    if (!tipo) throw new TipoEstoqueInicialNaoConfiguradoError();
    return tipo.id;
}
