import { prisma } from "../../lib/prisma/prisma.js";

interface IListarFormasPagamentoRequest {
    pagina: number;
    limite: number;
    ativo?: boolean | undefined;
}

export async function listarFormasPagamentoUseCase({
    pagina, limite, ativo,
}: IListarFormasPagamentoRequest) {
    const where = ativo !== undefined ? { ativo } : {};

    const [itens, total] = await prisma.$transaction([
        prisma.formaPagamento.findMany({
            where,
            select: { id: true, nome: true, requerTroco: true, permiteParcelamento: true, maxParcelas: true, ativo: true },
            orderBy: { nome: "asc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.formaPagamento.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}
