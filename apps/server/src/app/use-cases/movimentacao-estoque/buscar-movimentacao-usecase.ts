import { prisma } from "../../../lib/prisma/prisma.js";
import { MovimentacaoNaoEncontradaError } from "../../errors/movimentacao-estoque-errors.js";
import { incluirRelacionamentos } from "./shared/incluir-relacionamentos.js";

export async function buscarMovimentacaoUseCase({ id }: { id: string }) {
    const movimentacao = await prisma.movimentacaoEstoque.findUnique({
        where: { id },
        include: incluirRelacionamentos,
    });
    if (!movimentacao) throw new MovimentacaoNaoEncontradaError();

    return { movimentacao };
}
