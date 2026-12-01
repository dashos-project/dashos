// src/app/use-cases/tipo-servico-usecase.ts
import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import type { TipoServico } from "../../lib/prisma/generated/prisma/client.js";
import {
    TipoServicoJaExisteError,
    TipoServicoNaoEncontradoError,
    TipoServicoEmUsoError,
} from "../errors/tipo-servico-errors.js";

// tipos compartilhados
interface IDadosTipoServico {
    nome?: string | undefined;
    descricao?: string | undefined;
    precoBase?: number | null | undefined;
    prazoEstimadoHoras?: number | null | undefined;
    garantiaDias?: number | null | undefined;
}

interface ITipoServicoResponse {
    tipoServico: TipoServico;
}

// --- CREATE ---
interface ICriarTipoServicoRequest extends IDadosTipoServico {
    nome: string;
    descricao: string;
}

export async function criarTipoServicoUseCase(
    dados: ICriarTipoServicoRequest,
): Promise<ITipoServicoResponse> {
    const nomeEmUso = await prisma.tipoServico.findUnique({ where: { nome: dados.nome } });
    if (nomeEmUso) throw new TipoServicoJaExisteError();

    const tipoServico = await prisma.tipoServico.create({ data: removeUndefined(dados) });
    return { tipoServico };
}

// --- READ ---
interface IListarTiposServicoRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
}

export async function listarTiposServicoUseCase({
    pagina, limite, busca, ativo,
}: IListarTiposServicoRequest) {
    const where = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(busca ? { nome: { contains: busca, mode: "insensitive" as const } } : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.tipoServico.findMany({
            where,
            orderBy: { nome: "asc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.tipoServico.count({ where }),
    ]);

    // OS distintas em que o serviço aparece: a mesma OS pode ter mais de uma linha do serviço (ex.: inclusão e
    // remoção pendentes de uma nova proposta), então a contagem agrupa por OS em vez de contar linhas.
    const pares = itens.length > 0
        ? await prisma.itemServicoOs.groupBy({
            by: ["tipoServicoId", "osId"],
            where: { tipoServicoId: { in: itens.map((item) => item.id) } },
        })
        : [];
    const quantidadePorServico = new Map<number, number>();
    for (const { tipoServicoId } of pares) {
        quantidadePorServico.set(tipoServicoId, (quantidadePorServico.get(tipoServicoId) ?? 0) + 1);
    }

    return {
        itens: itens.map((item) => ({ ...item, quantidadeOs: quantidadePorServico.get(item.id) ?? 0 })),
        total,
        pagina,
        limite,
    };
}

// --- READ (um) ---
export async function buscarTipoServicoUseCase(
    { id }: { id: number },
): Promise<ITipoServicoResponse> {
    const tipoServico = await prisma.tipoServico.findUnique({ where: { id } });
    if (!tipoServico) throw new TipoServicoNaoEncontradoError();

    return { tipoServico };
}

// --- UPDATE ---
interface IAtualizarTipoServicoRequest extends IDadosTipoServico {
    id: number;
    ativo?: boolean | undefined;
}

export async function atualizarTipoServicoUseCase({
    id, ...campos
}: IAtualizarTipoServicoRequest): Promise<ITipoServicoResponse> {
    const existente = await prisma.tipoServico.findUnique({ where: { id } });
    if (!existente) throw new TipoServicoNaoEncontradoError();

    if (campos.nome && campos.nome !== existente.nome) {
        const nomeEmUso = await prisma.tipoServico.findUnique({ where: { nome: campos.nome } });
        if (nomeEmUso) throw new TipoServicoJaExisteError();
    }

    const tipoServico = await prisma.tipoServico.update({
        where: { id },
        data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
    });

    return { tipoServico };
}

// --- DELETE ---
export async function excluirTipoServicoUseCase({ id }: { id: number }): Promise<void> {
    const existente = await prisma.tipoServico.findUnique({ where: { id } });
    if (!existente) throw new TipoServicoNaoEncontradoError();

    const itensVinculados = await prisma.itemServicoOs.count({ where: { tipoServicoId: id } });
    if (itensVinculados > 0) throw new TipoServicoEmUsoError();

    await prisma.tipoServico.delete({ where: { id } });
}