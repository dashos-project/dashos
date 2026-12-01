import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import { somenteDigitos } from "../../lib/utils/documento.js";
import type { Fornecedor } from "../../lib/prisma/generated/prisma/client.js";
import {
    FornecedorJaExisteError,
    FornecedorNaoEncontradoError,
    FornecedorEmUsoError,
} from "../errors/fornecedor-errors.js";

interface IDadosFornecedor {
    nomeFantasia?: string | undefined;
    cnpj?: string | null | undefined;
    telefone?: string | null | undefined;
    email?: string | null | undefined;
    contatoResponsavel?: string | null | undefined;
    observacoes?: string | null | undefined;
    logradouro?: string | null | undefined;
    numero?: string | null | undefined;
    complemento?: string | null | undefined;
    bairro?: string | null | undefined;
    cidade?: string | null | undefined;
    estado?: string | null | undefined;
    cep?: string | null | undefined;
}

interface IFornecedorResponse {
    fornecedor: Fornecedor;
}

// --- CREATE ---
interface ICriarFornecedorRequest extends IDadosFornecedor {
    nomeFantasia: string;
}

export async function criarFornecedorUseCase(
    dados: ICriarFornecedorRequest,
): Promise<IFornecedorResponse> {
    if (dados.cnpj) {
        const cnpjEmUso = await prisma.fornecedor.findFirst({ where: { cnpj: dados.cnpj } });
        if (cnpjEmUso) throw new FornecedorJaExisteError();
    }

    const fornecedor = await prisma.fornecedor.create({ data: removeUndefined(dados) });
    return { fornecedor };
}

// --- READ ---
interface IListarFornecedoresRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
}

export async function listarFornecedoresUseCase({
    pagina, limite, busca, ativo,
}: IListarFornecedoresRequest) {
    const cnpjBusca = busca ? somenteDigitos(busca) : "";

    const where = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(busca
            ? {
                OR: [
                    { nomeFantasia: { contains: busca, mode: "insensitive" as const } },
                    { email: { contains: busca, mode: "insensitive" as const } },
                    { contatoResponsavel: { contains: busca, mode: "insensitive" as const } },
                    ...(cnpjBusca ? [{ cnpj: { contains: cnpjBusca } }] : []),
                ],
            }
            : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.fornecedor.findMany({
            where,
            orderBy: { nomeFantasia: "asc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.fornecedor.count({ where }),
    ]);

    return { itens, total, pagina, limite };
}

// --- READ (um) ---
export async function buscarFornecedorUseCase(
    { id }: { id: string },
): Promise<IFornecedorResponse> {
    const fornecedor = await prisma.fornecedor.findUnique({ where: { id } });
    if (!fornecedor) throw new FornecedorNaoEncontradoError();

    return { fornecedor };
}

// --- UPDATE ---
interface IAtualizarFornecedorRequest extends IDadosFornecedor {
    id: string;
    ativo?: boolean | undefined;
}

export async function atualizarFornecedorUseCase({
    id, ...campos
}: IAtualizarFornecedorRequest): Promise<IFornecedorResponse> {
    const existente = await prisma.fornecedor.findUnique({ where: { id } });
    if (!existente) throw new FornecedorNaoEncontradoError();

    if (campos.cnpj && campos.cnpj !== existente.cnpj) {
        const cnpjEmUso = await prisma.fornecedor.findFirst({
            where: { cnpj: campos.cnpj, id: { not: id } },
        });
        if (cnpjEmUso) throw new FornecedorJaExisteError();
    }

    const fornecedor = await prisma.fornecedor.update({
        where: { id },
        data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
    });

    return { fornecedor };
}

// --- DELETE ---
export async function excluirFornecedorUseCase({ id }: { id: string }): Promise<void> {
    const existente = await prisma.fornecedor.findUnique({ where: { id } });
    if (!existente) throw new FornecedorNaoEncontradoError();

    const [pecas, produtos, movimentacoes] = await Promise.all([
        prisma.peca.count({ where: { fornecedorId: id } }),
        prisma.produto.count({ where: { fornecedorId: id } }),
        prisma.movimentacaoEstoque.count({ where: { fornecedorId: id } }),
    ]);
    if (pecas + produtos + movimentacoes > 0) throw new FornecedorEmUsoError();

    await prisma.fornecedor.delete({ where: { id } });
}
