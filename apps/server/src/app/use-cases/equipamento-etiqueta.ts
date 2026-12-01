import type { Prisma } from "../../lib/prisma/generated/prisma/client.js";
import { AssistenciaNaoConfiguradaError } from "../errors/ordem-servico-errors.js";
import { EtiquetaEquipamentoEmUsoError } from "../errors/equipamento-erros.js";

export function codigoEtiqueta(numero: number): string {
    return `EQP-${String(numero).padStart(6, "0")}`;
}

// Menor número de etiqueta livre a partir de `inicio`. Etiquetas informadas manualmente à frente da sequência são
// puladas quando ela as alcança; só as etiquetas no padrão EQP-000000 participam da sequência.
async function proximoNumeroLivre(tx: Prisma.TransactionClient, inicio: number): Promise<number> {
    const [linha] = await tx.$queryRaw<{ numero: number }[]>`
        SELECT MIN(c.n)::int AS numero
          FROM (SELECT ${inicio}::int AS n
                UNION ALL
                SELECT substring(e.equ_codigo_etiqueta FROM 5)::int + 1
                  FROM tb_equipamento e
                 WHERE e.equ_codigo_etiqueta ~ '^EQP-[0-9]{6}$'
                   AND substring(e.equ_codigo_etiqueta FROM 5)::int >= ${inicio}) c
         WHERE NOT EXISTS (
               SELECT 1 FROM tb_equipamento x WHERE x.equ_codigo_etiqueta = 'EQP-' || lpad(c.n::text, 6, '0'))`;
    return linha?.numero ?? inicio;
}

// sugestão para o formulário: não consome a sequência
export async function sugerirEtiqueta(tx: Prisma.TransactionClient) {
    const assistencia = await tx.assistencia.findFirst({ select: { proxNumeroEtiqueta: true } });
    if (!assistencia) throw new AssistenciaNaoConfiguradaError();
    return { codigo: codigoEtiqueta(await proximoNumeroLivre(tx, assistencia.proxNumeroEtiqueta)) };
}

// Reserva a etiqueta dentro da transação de criação, com a linha da assistência travada até o fim da transação.
// Sem etiqueta informada (ou com a própria sugestão) a sequência avança; uma etiqueta manual é usada sem mover a
// sequência, que continua de onde estava.
export async function reservarEtiqueta(tx: Prisma.TransactionClient, informada?: string | null): Promise<string> {
    const [assistencia] = await tx.$queryRaw<{ id: string; prox: number }[]>`
        SELECT ass_id AS id, ass_prox_numero_etiqueta AS prox FROM tb_assistencia LIMIT 1 FOR UPDATE`;
    if (!assistencia) throw new AssistenciaNaoConfiguradaError();

    const livre = await proximoNumeroLivre(tx, assistencia.prox);
    if (!informada || informada === codigoEtiqueta(livre)) {
        await tx.assistencia.update({
            where: { id: assistencia.id },
            data: { proxNumeroEtiqueta: livre + 1, dtAtualizacao: new Date() },
        });
        return codigoEtiqueta(livre);
    }

    await garantirEtiquetaDisponivel(tx, informada);
    return informada;
}

export async function garantirEtiquetaDisponivel(tx: Prisma.TransactionClient, codigo: string, ignorarId?: string) {
    const emUso = await tx.equipamento.findFirst({
        where: { codigoEtiqueta: codigo, ...(ignorarId ? { id: { not: ignorarId } } : {}) },
        select: { id: true },
    });
    if (emUso) throw new EtiquetaEquipamentoEmUsoError(codigo);
}
