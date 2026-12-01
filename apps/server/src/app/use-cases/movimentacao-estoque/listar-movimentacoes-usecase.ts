import { prisma } from "../../../lib/prisma/prisma.js";
import { incluirRelacionamentos } from "./shared/incluir-relacionamentos.js";
import type { Sentido } from "./shared/tipo-movimentacao.js";
import type { TipoItem } from "./shared/item-estoque.js";

interface IListarMovimentacoesRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    sentido?: Sentido | undefined;
    tiposMovimentacaoIds?: number[] | undefined;
    ordem: "data_desc" | "data_asc";
    tipoItem?: TipoItem | undefined;
    pecaId?: string | undefined;
    produtoId?: string | undefined;
    fornecedorId?: string | undefined;
    usuarioId?: string | undefined;
    osId?: string | undefined;
    vendaId?: string | undefined;
    dataInicio?: Date | undefined;
    dataFim?: Date | undefined;
}

export async function listarMovimentacoesUseCase({
    pagina, limite, busca, sentido, tiposMovimentacaoIds, ordem, tipoItem, pecaId, produtoId,
    fornecedorId, usuarioId, osId, vendaId, dataInicio, dataFim,
}: IListarMovimentacoesRequest) {
    const where = {
        ...(sentido ? { tipoMovimentacao: { tipo: sentido } } : {}),
        ...(tiposMovimentacaoIds ? { tipoMovimentacaoId: { in: tiposMovimentacaoIds } } : {}),
        ...(tipoItem === "peca" ? { pecaId: { not: null } } : {}),
        ...(tipoItem === "produto" ? { produtoId: { not: null } } : {}),
        ...(pecaId ? { pecaId } : {}),
        ...(produtoId ? { produtoId } : {}),
        ...(fornecedorId ? { fornecedorId } : {}),
        ...(usuarioId ? { usuarioId } : {}),
        ...(osId ? { osId } : {}),
        ...(vendaId ? { vendaId } : {}),
        // nome ou código da peça/produto movimentado
        ...(busca
            ? {
                OR: [
                    { peca: { nome: { contains: busca, mode: "insensitive" as const } } },
                    { peca: { cod: { contains: busca, mode: "insensitive" as const } } },
                    { produto: { nome: { contains: busca, mode: "insensitive" as const } } },
                    { produto: { cod: { contains: busca, mode: "insensitive" as const } } },
                ],
            }
            : {}),
        ...(dataInicio || dataFim
            ? {
                dtMovimentacao: {
                    ...(dataInicio ? { gte: dataInicio } : {}),
                    ...(dataFim ? { lte: dataFim } : {}),
                },
            }
            : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.movimentacaoEstoque.findMany({
            where,
            include: incluirRelacionamentos,
            orderBy: [{ dtMovimentacao: ordem === "data_asc" ? "asc" : "desc" }, { id: "asc" }],
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.movimentacaoEstoque.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}
