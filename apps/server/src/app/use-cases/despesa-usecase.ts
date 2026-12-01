import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import type { Despesa } from "../../lib/prisma/generated/prisma/client.js";
import {
    DespesaNaoEncontradaError,
    FormaPagamentoInvalidaError,
} from "../errors/despesa-errors.js";

const incluirRelacionamentos = {
    usuario: { select: { id: true, nomeCompleto: true } },
    formaPagamento: { select: { id: true, nome: true } },
} as const;

interface IDadosDespesa {
    categoria?: string | undefined;
    descricao?: string | undefined;
    valor?: number | undefined;
    dataDespesa?: Date | undefined;
    documento?: string | null | undefined;
    observacoes?: string | null | undefined;
    formaPagamentoId?: number | undefined;
}

async function garantirFormaPagamentoExiste(formaPagamentoId: number) {
    const formaPagamento = await prisma.formaPagamento.findUnique({
        where: { id: formaPagamentoId },
    });

    if (!formaPagamento || !formaPagamento.ativo) {
        throw new FormaPagamentoInvalidaError();
    }
}

interface ICriarDespesaRequest extends IDadosDespesa {
    categoria: string;
    descricao: string;
    valor: number;
    formaPagamentoId: number;
    usuarioId: string;
}

export async function criarDespesaUseCase({ usuarioId, ...dados }: ICriarDespesaRequest) {
    await garantirFormaPagamentoExiste(dados.formaPagamentoId);

    const despesa = await prisma.despesa.create({
        data: {
            ...removeUndefined(dados),
            usuarioId,
        },
        include: incluirRelacionamentos,
    });

    return { despesa };
}

interface IListarDespesasRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    categoria?: string | undefined;
    formaPagamentoId?: number | undefined;
    dataInicio?: Date | undefined;
    dataFim?: Date | undefined;
}

export async function listarDespesasUseCase({
    pagina,
    limite,
    busca,
    categoria,
    formaPagamentoId,
    dataInicio,
    dataFim,
}: IListarDespesasRequest) {
    const dataDespesaWhere: { gte?: Date; lte?: Date } = {};
    if (dataInicio) dataDespesaWhere.gte = dataInicio;
    if (dataFim) dataDespesaWhere.lte = dataFim;

    const where = {
        ...(categoria ? { categoria: { contains: categoria, mode: "insensitive" as const } } : {}),
        ...(formaPagamentoId ? { formaPagamentoId } : {}),
        ...(Object.keys(dataDespesaWhere).length ? { dataDespesa: dataDespesaWhere } : {}),
        ...(busca
            ? {
                OR: [
                    { categoria: { contains: busca, mode: "insensitive" as const } },
                    { descricao: { contains: busca, mode: "insensitive" as const } },
                    { documento: { contains: busca, mode: "insensitive" as const } },
                    { observacoes: { contains: busca, mode: "insensitive" as const } },
                ],
            }
            : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.despesa.findMany({
            where,
            include: incluirRelacionamentos,
            orderBy: { dataDespesa: "desc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.despesa.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}

export async function buscarDespesaUseCase({ id }: { id: string }) {
    const despesa = await prisma.despesa.findUnique({
        where: { id },
        include: incluirRelacionamentos,
    });

    if (!despesa) throw new DespesaNaoEncontradaError();

    return { despesa };
}

interface IAtualizarDespesaRequest extends IDadosDespesa {
    id: string;
}

export async function atualizarDespesaUseCase({ id, ...campos }: IAtualizarDespesaRequest) {
    const existente: Despesa | null = await prisma.despesa.findUnique({ where: { id } });
    if (!existente) throw new DespesaNaoEncontradaError();

    if (campos.formaPagamentoId && campos.formaPagamentoId !== existente.formaPagamentoId) {
        await garantirFormaPagamentoExiste(campos.formaPagamentoId);
    }

    const despesa = await prisma.despesa.update({
        where: { id },
        data: {
            ...removeUndefined(campos),
            dtAtualizacao: new Date(),
        },
        include: incluirRelacionamentos,
    });

    return { despesa };
}

export async function excluirDespesaUseCase({ id }: { id: string }): Promise<void> {
    const existente = await prisma.despesa.findUnique({ where: { id } });
    if (!existente) throw new DespesaNaoEncontradaError();

    await prisma.despesa.delete({ where: { id } });
}
