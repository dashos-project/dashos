import { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { prisma } from "../../../lib/prisma/prisma.js";
import type { TipoItem } from "../movimentacao-estoque/shared/item-estoque.js";

const PREFIXO: Record<TipoItem, string> = { peca: "PEC", produto: "PRO" };
const COLUNA: Record<TipoItem, Prisma.Sql> = {
    peca: Prisma.raw("pec_cod"),
    produto: Prisma.raw("pro_cod"),
};
const TABELA: Record<TipoItem, Prisma.Sql> = {
    peca: Prisma.raw("tb_peca"),
    produto: Prisma.raw("tb_produto"),
};
const DIGITOS = 6;

export function formatarCodigo(tipo: TipoItem, numero: number): string {
    return `${PREFIXO[tipo]}-${String(numero).padStart(DIGITOS, "0")}`;
}

// Sem coluna contadora no banco: a sequência continua a partir do maior código no padrão PEC-000000/PRO-000000.
// Códigos de barras e outros formatos informados manualmente não participam da sequência.
async function proximoNumero(db: Prisma.TransactionClient, tipo: TipoItem): Promise<number> {
    const prefixo = PREFIXO[tipo];
    const padrao = `^${prefixo}-[0-9]{${DIGITOS},}$`;
    const [linha] = await db.$queryRaw<{ numero: number }[]>`
        SELECT (COALESCE(MAX(substring(${COLUNA[tipo]} FROM ${prefixo.length + 2})::bigint), 0) + 1)::int AS numero
          FROM ${TABELA[tipo]}
         WHERE ${COLUNA[tipo]} ~ ${padrao}`;
    return linha?.numero ?? 1;
}

// tb_peca/tb_produto não têm índice único no código: a trava transacional serializa as gravações de código
// do mesmo tipo de item até o fim da transação, fechando a corrida entre a verificação e a gravação.
export async function travarCodigos(tx: Prisma.TransactionClient, tipo: TipoItem) {
    await tx.$queryRaw`SELECT 1 AS ok FROM (SELECT pg_advisory_xact_lock(hashtext(${`codigo-item:${tipo}`}))) AS trava`;
}

// sugestão para o formulário: não reserva o código
export async function sugerirCodigoUseCase(tipo: TipoItem) {
    return { codigo: formatarCodigo(tipo, await proximoNumero(prisma, tipo)) };
}

export async function codigoEmUso(tx: Prisma.TransactionClient, tipo: TipoItem, codigo: string, ignorarId?: string) {
    const where = {
        cod: { equals: codigo, mode: "insensitive" as const },
        ...(ignorarId ? { id: { not: ignorarId } } : {}),
    };
    const existente = tipo === "peca"
        ? await tx.peca.findFirst({ where, select: { id: true } })
        : await tx.produto.findFirst({ where, select: { id: true } });
    return existente !== null;
}

// Código final do cadastro (chamar após travarCodigos): o informado, se livre, ou o próximo da sequência.
// Retorna null quando o código informado já pertence a outro item.
export async function definirCodigo(tx: Prisma.TransactionClient, tipo: TipoItem, informado: string | null | undefined) {
    const codigo = informado?.trim();
    if (!codigo) return formatarCodigo(tipo, await proximoNumero(tx, tipo));
    return (await codigoEmUso(tx, tipo, codigo)) ? null : codigo;
}
