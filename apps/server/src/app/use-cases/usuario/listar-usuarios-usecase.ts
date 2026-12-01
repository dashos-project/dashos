import { prisma } from "../../../lib/prisma/prisma.js";
import { selecionarDadosUsuario } from "./shared/dados-usuario.js";

interface IListarUsuariosRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
    perfilId?: number | undefined;
}

export async function listarUsuariosUseCase({
    pagina, limite, busca, ativo, perfilId,
}: IListarUsuariosRequest) {
    const where = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(perfilId ? { perfilId } : {}),
        ...(busca
            ? {
                OR: [
                    { nomeCompleto: { contains: busca, mode: "insensitive" as const } },
                    { email: { contains: busca, mode: "insensitive" as const } },
                ],
            }
            : {}),
    };

    const [itens, total, totalUsuarios, ativos, inativos] = await prisma.$transaction([
        prisma.usuario.findMany({
            where,
            select: selecionarDadosUsuario,
            orderBy: { nomeCompleto: "asc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.usuario.count({ where }),
        prisma.usuario.count(),
        prisma.usuario.count({ where: { ativo: true } }),
        prisma.usuario.count({ where: { ativo: false } }),
    ]);

    return { itens, total, pagina, limite, resumo: { total: totalUsuarios, ativos, inativos } };
}
