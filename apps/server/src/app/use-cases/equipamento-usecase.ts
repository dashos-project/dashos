// src/app/use-cases/equipamento-usecase.ts
import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import {
    EquipamentoNaoEncontradoError,
    EquipamentoSerieImeiJaExisteError,
    EquipamentoEmUsoError,
    TipoEquipamentoNaoEncontradoError,
} from "../errors/equipamento-erros.js";
import { garantirEtiquetaDisponivel, reservarEtiqueta, sugerirEtiqueta } from "./equipamento-etiqueta.js";
import { ClienteNaoEncontradoError } from "../errors/cliente-errors.js";

// o que volta junto em listagem e busca
const incluirRelacionamentos = {
    tipoEquipamento: true,
    cliente: { select: { id: true, nome: true } },
} as const;

// tipos compartilhados
interface IDadosEquipamento {
    tipoEquipId?: number | undefined;
    nome?: string | null | undefined;
    marca?: string | null | undefined;
    modelo?: string | null | undefined;
    cor?: string | null | undefined;
    serieImei?: string | null | undefined;
    codigoEtiqueta?: string | null | undefined;
}

// --- CREATE ---
interface ICriarEquipamentoRequest extends IDadosEquipamento {
    clienteId: string;
    tipoEquipId: number;
}

export async function criarEquipamentoUseCase(dados: ICriarEquipamentoRequest) {
    const cliente = await prisma.cliente.findUnique({ where: { id: dados.clienteId } });
    if (!cliente) throw new ClienteNaoEncontradoError();

    const tipoEquipamento = await prisma.tipoEquipamento.findUnique({ where: { id: dados.tipoEquipId } });
    if (!tipoEquipamento) throw new TipoEquipamentoNaoEncontradoError();

    if (dados.serieImei) {
        const serieEmUso = await prisma.equipamento.findFirst({ where: { serieImei: dados.serieImei } });
        if (serieEmUso) throw new EquipamentoSerieImeiJaExisteError();
    }

    const equipamento = await prisma.$transaction(async (tx) => {
        const codigoEtiqueta = await reservarEtiqueta(tx, dados.codigoEtiqueta);
        return tx.equipamento.create({
            data: { ...removeUndefined(dados), codigoEtiqueta },
            include: incluirRelacionamentos,
        });
    });
    return { equipamento };
}

// etiqueta sugerida no formulário; só é consumida quando o equipamento é criado
export async function proximaEtiquetaUseCase() {
    return sugerirEtiqueta(prisma);
}

// --- READ ---
interface IListarEquipamentosRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
    clienteId?: string | undefined;
    tipoEquipId?: number | undefined;
}

export async function listarEquipamentosUseCase({
    pagina, limite, busca, ativo, clienteId, tipoEquipId,
}: IListarEquipamentosRequest) {
    const where = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(clienteId ? { clienteId } : {}),
        ...(tipoEquipId ? { tipoEquipId } : {}),
        ...(busca
            ? {
                OR: [
                    { nome: { contains: busca, mode: "insensitive" as const } },
                    { marca: { contains: busca, mode: "insensitive" as const } },
                    { modelo: { contains: busca, mode: "insensitive" as const } },
                    { serieImei: { contains: busca, mode: "insensitive" as const } },
                    { codigoEtiqueta: { contains: busca, mode: "insensitive" as const } },
                ],
            }
            : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.equipamento.findMany({
            where,
            include: incluirRelacionamentos,
            orderBy: { dtCadastro: "desc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.equipamento.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}

// --- READ (um) ---
export async function buscarEquipamentoUseCase({ id }: { id: string }) {
    const equipamento = await prisma.equipamento.findUnique({
        where: { id },
        include: incluirRelacionamentos,
    });
    if (!equipamento) throw new EquipamentoNaoEncontradoError();

    return { equipamento };
}

// --- UPDATE ---
// clienteId não entra porque a OS guarda cliente + equipamento,
// então trocar o dono do equipamento deixaria OS antigas incoerentes
interface IAtualizarEquipamentoRequest extends IDadosEquipamento {
    id: string;
    ativo?: boolean | undefined;
}

export async function atualizarEquipamentoUseCase({
    id, ...campos
}: IAtualizarEquipamentoRequest) {
    const existente = await prisma.equipamento.findUnique({ where: { id } });
    if (!existente) throw new EquipamentoNaoEncontradoError();

    if (campos.tipoEquipId !== undefined && campos.tipoEquipId !== existente.tipoEquipId) {
        const tipoEquipamento = await prisma.tipoEquipamento.findUnique({ where: { id: campos.tipoEquipId } });
        if (!tipoEquipamento) throw new TipoEquipamentoNaoEncontradoError();
    }

    if (campos.serieImei && campos.serieImei !== existente.serieImei) {
        const serieEmUso = await prisma.equipamento.findFirst({
            where: { serieImei: campos.serieImei, id: { not: id } },
        });
        if (serieEmUso) throw new EquipamentoSerieImeiJaExisteError();
    }

    // o formato é livre (validado no controller); só a unicidade é conferida
    if (campos.codigoEtiqueta && campos.codigoEtiqueta !== existente.codigoEtiqueta) {
        await garantirEtiquetaDisponivel(prisma, campos.codigoEtiqueta, id);
    }

    const equipamento = await prisma.equipamento.update({
        where: { id },
        data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
        include: incluirRelacionamentos,
    });

    return { equipamento };
}

// --- DELETE ---
export async function excluirEquipamentoUseCase({ id }: { id: string }): Promise<void> {
    const existente = await prisma.equipamento.findUnique({ where: { id } });
    if (!existente) throw new EquipamentoNaoEncontradoError();

    const ordensVinculadas = await prisma.ordemServico.count({ where: { equipamentoId: id } });
    if (ordensVinculadas > 0) throw new EquipamentoEmUsoError();

    await prisma.equipamento.delete({ where: { id } });
}