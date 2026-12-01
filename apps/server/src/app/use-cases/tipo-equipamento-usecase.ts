import { prisma } from "../../lib/prisma/prisma.js";
import { TipoEquipamentoJaExisteError } from "../errors/equipamento-erros.js";

interface ICriarTipoEquipamentoRequest {
    descricao: string;
}

export async function criarTipoEquipamentoUseCase(dados: ICriarTipoEquipamentoRequest) {
    const existente = await prisma.tipoEquipamento.findUnique({
        where: { descricao: dados.descricao },
    });
    if (existente) throw new TipoEquipamentoJaExisteError();

    const tipoEquipamento = await prisma.tipoEquipamento.create({ data: dados });
    return { tipoEquipamento };
}

interface IListarTiposEquipamentoRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
}

export async function listarTiposEquipamentoUseCase({
    pagina, limite, busca,
}: IListarTiposEquipamentoRequest) {
    const where = busca
        ? { descricao: { contains: busca, mode: "insensitive" as const } }
        : {};

    const [itens, total] = await prisma.$transaction([
        prisma.tipoEquipamento.findMany({
            where,
            select: { id: true, descricao: true },
            orderBy: { descricao: "asc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.tipoEquipamento.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}
