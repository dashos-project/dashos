import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { prisma } from "../../../lib/prisma/prisma.js";
import { codigoVenda, type StatusVenda, type TipoVenda } from "./shared/numerar-venda.js";

export const ORDENS_VENDA = [
    "data_desc", "data_asc", "numero_desc", "numero_asc", "total_desc", "total_asc", "cliente_asc", "cliente_desc",
] as const;
export type OrdemVenda = (typeof ORDENS_VENDA)[number];

// o número desempata critérios com valores repetidos, mantendo a paginação estável
function ordenacaoVenda(ordem: OrdemVenda): Prisma.VendaOrderByWithRelationInput[] {
    const sentido = ordem.endsWith("_desc") ? "desc" : "asc";
    if (ordem.startsWith("numero")) return [{ numero: sentido }];
    if (ordem.startsWith("total")) return [{ valorTotal: sentido }, { numero: "desc" }];
    if (ordem.startsWith("cliente")) return [{ cliente: { nome: sentido } }, { numero: "desc" }];
    return [{ data: sentido }, { numero: sentido }];
}

interface IListarVendasRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    status?: StatusVenda | undefined;
    tipo?: TipoVenda | undefined;
    clienteId?: string | undefined;
    osId?: string | undefined;
    usuarioId?: string | undefined;
    dataInicio?: Date | undefined;
    dataFim?: Date | undefined;
    ordem?: OrdemVenda | undefined;
}

export async function listarVendasUseCase({
    pagina, limite, busca, status, tipo, clienteId, osId, usuarioId, dataInicio, dataFim, ordem = "data_desc",
}: IListarVendasRequest) {
    // busca: número da venda (ex.: "12" ou "VD-000012") ou nome do cliente
    const numeroBusca = busca ? Number(busca.replace(/^vd-?/i, "")) : NaN;
    const where = {
        ...(status ? { status } : {}),
        ...(tipo ? { tipo } : {}),
        ...(clienteId ? { clienteId } : {}),
        ...(osId ? { osId } : {}),
        ...(usuarioId ? { usuarioId } : {}),
        ...(dataInicio || dataFim
            ? {
                data: {
                    ...(dataInicio ? { gte: dataInicio } : {}),
                    ...(dataFim ? { lte: dataFim } : {}),
                },
            }
            : {}),
        ...(busca
            ? {
                OR: [
                    ...(Number.isInteger(numeroBusca) ? [{ numero: numeroBusca }] : []),
                    { cliente: { nome: { contains: busca, mode: "insensitive" as const } } },
                ],
            }
            : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.venda.findMany({
            where,
            include: {
                cliente: { select: { id: true, nome: true } },
                usuario: { select: { id: true, nomeCompleto: true } },
                os: { select: { id: true, numero: true, codigo: true } },
                _count: { select: { produtosVenda: true } },
            },
            orderBy: ordenacaoVenda(ordem),
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.venda.count({ where }),
    ]);

    return {
        itens: itens.map((v) => ({
            id: v.id,
            codigo: codigoVenda(v.numero),
            numero: v.numero,
            tipo: v.tipo,
            status: v.status,
            data: v.data,
            cliente: v.cliente,
            vendedor: v.usuario,
            os: v.os,
            quantidadeProdutos: v._count.produtosVenda,
            valorSubtotal: v.valorSubtotal,
            descontoTotal: v.descontoTotal,
            valorTotal: v.valorTotal,
        })),
        total,
        pagina,
        limite,
    };
}
