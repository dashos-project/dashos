import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { EstoqueInsuficienteOsError } from "../../../errors/ordem-servico-errors.js";
import { SITUACAO_ITEM } from "./situacao-item.js";

// A disponibilidade é o saldo físico registrado (tb_peca.pec_estoque_atual): peças de propostas e orçamentos não
// reservam estoque. Compara o saldo com as peças que a OS ainda vai consumir (sem baixa e fora de remoção pendente).
export async function garantirEstoqueDasPecas(tx: Prisma.TransactionClient, osId: string) {
    const linhas = await tx.pecaPorOs.findMany({
        where: { osId, estoqueBaixado: false, situacao: { not: SITUACAO_ITEM.remocaoPendente } },
        select: { pecaId: true, qtd: true, peca: { select: { nome: true, estoqueAtual: true } } },
    });

    const porPeca = new Map<string, { nome: string; necessario: number; disponivel: number }>();
    for (const linha of linhas) {
        const atual = porPeca.get(linha.pecaId);
        const necessario = (atual?.necessario ?? 0) + linha.qtd.toNumber();
        porPeca.set(linha.pecaId, { nome: linha.peca.nome, necessario, disponivel: linha.peca.estoqueAtual });
    }

    const faltas = [...porPeca.values()].filter((p) => p.disponivel < p.necessario);
    if (faltas.length > 0) throw new EstoqueInsuficienteOsError(faltas);
}
