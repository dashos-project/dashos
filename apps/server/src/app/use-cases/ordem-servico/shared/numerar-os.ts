import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { AssistenciaNaoConfiguradaError, CodigoOsEmUsoError } from "../../../errors/ordem-servico-errors.js";
import { codigoOs } from "./fluxo-status.js";

// Menor número de OS livre a partir de `inicio`. Números informados manualmente à frente da sequência são pulados
// quando ela os alcança; a busca percorre apenas os números já usados a partir de `inicio` (índice uq_os_numero).
async function proximoNumeroLivre(tx: Prisma.TransactionClient, inicio: number): Promise<number> {
    const [linha] = await tx.$queryRaw<{ numero: number }[]>`
        SELECT MIN(c.n)::int AS numero
          FROM (SELECT ${inicio}::int AS n
                UNION ALL
                SELECT o.ods_numero + 1 FROM tb_ordem_servico o WHERE o.ods_numero >= ${inicio}) c
         WHERE NOT EXISTS (SELECT 1 FROM tb_ordem_servico x WHERE x.ods_numero = c.n)`;
    return linha?.numero ?? inicio;
}

// sugestão para o formulário: não consome a sequência (abrir e fechar o formulário não gera saltos)
export async function sugerirNumeroOs(tx: Prisma.TransactionClient) {
    const assistencia = await tx.assistencia.findFirst({ select: { proxNumeroOs: true } });
    if (!assistencia) throw new AssistenciaNaoConfiguradaError();
    const numero = await proximoNumeroLivre(tx, assistencia.proxNumeroOs);
    return { numero, codigo: codigoOs(numero) };
}

const FORMATO_SEQUENCIA = /^OS-(\d{6})$/;

// Número da sequência representado pelo código (OS-000012 → 12); nulo para códigos personalizados.
function numeroDoCodigo(codigo: string): number | null {
    const numero = Number(FORMATO_SEQUENCIA.exec(codigo)?.[1] ?? NaN);
    return Number.isInteger(numero) && numero > 0 ? numero : null;
}

// Reserva o código da OS dentro da transação de criação. A linha da assistência fica travada até o fim da transação,
// serializando criações simultâneas. Sem código informado (ou com o próprio código sugerido) a sequência avança.
// Um código diferente é usado sem mover a sequência: no padrão OS-000000 ele ocupa o número correspondente (que a
// sequência pula ao alcançá-lo); fora do padrão, a OS fica sem número.
export async function reservarCodigoOs(
    tx: Prisma.TransactionClient,
    codigoInformado?: string,
): Promise<{ numero: number | null; codigo: string }> {
    const [assistencia] = await tx.$queryRaw<{ id: string; prox: number }[]>`
        SELECT ass_id AS id, ass_prox_numero_os AS prox FROM tb_assistencia LIMIT 1 FOR UPDATE`;
    if (!assistencia) throw new AssistenciaNaoConfiguradaError();

    const livre = await proximoNumeroLivre(tx, assistencia.prox);
    if (codigoInformado === undefined || codigoInformado === codigoOs(livre)) {
        await tx.assistencia.update({
            where: { id: assistencia.id },
            data: { proxNumeroOs: livre + 1, dtAtualizacao: new Date() },
        });
        return { numero: livre, codigo: codigoOs(livre) };
    }

    await garantirCodigoOsDisponivel(tx, codigoInformado);
    return { numero: numeroDoCodigo(codigoInformado), codigo: codigoInformado };
}

export async function garantirCodigoOsDisponivel(tx: Prisma.TransactionClient, codigo: string) {
    const numero = numeroDoCodigo(codigo);
    const emUso = await tx.ordemServico.findFirst({
        where: { OR: [{ codigo }, ...(numero !== null ? [{ numero }] : [])] },
        select: { id: true },
    });
    if (emUso) throw new CodigoOsEmUsoError(codigo);
}
