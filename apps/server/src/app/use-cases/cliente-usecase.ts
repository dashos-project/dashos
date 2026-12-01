import { prisma } from "../../lib/prisma/prisma.js";
import { removeUndefined } from "../../lib/utils/remove-undefined.js";
import { somenteDigitos, tipoDoDocumento } from "../../lib/utils/documento.js";
import type { Cliente } from "../../lib/prisma/generated/prisma/client.js";
import {
    ClienteJaExisteError,
    ClienteNaoEncontradoError,
    ClienteEmUsoError,
    ClienteDocumentoIncompativelError,
} from "../errors/cliente-errors.js";

interface IDadosCliente {
    nome?: string | undefined;
    tipo?: string | undefined;
    cpfCnpj?: string | null | undefined;
    tel1?: string | null | undefined;
    tel2?: string | null | undefined;
    email?: string | null | undefined;
    obs?: string | null | undefined;
    logradouro?: string | null | undefined;
    numero?: string | null | undefined;
    complemento?: string | null | undefined;
    bairro?: string | null | undefined;
    cidade?: string | null | undefined;
    estado?: string | null | undefined;
    cep?: string | null | undefined;
}

interface IClienteResponse {
    cliente: Cliente;
}

// F exige CPF (11 dígitos válidos), J exige CNPJ (14 dígitos válidos)
function validarCoerenciaDocumento(tipo: string, cpfCnpj: string | null | undefined) {
    if (cpfCnpj && tipoDoDocumento(cpfCnpj) !== tipo) {
        throw new ClienteDocumentoIncompativelError();
    }
}

// --- CREATE ---
interface ICriarClienteRequest extends IDadosCliente {
    nome: string;
    tipo: string;
}

export async function criarClienteUseCase(
    dados: ICriarClienteRequest,
): Promise<IClienteResponse> {
    validarCoerenciaDocumento(dados.tipo, dados.cpfCnpj);

    if (dados.cpfCnpj) {
        const documentoEmUso = await prisma.cliente.findFirst({ where: { cpfCnpj: dados.cpfCnpj } });
        if (documentoEmUso) throw new ClienteJaExisteError();
    }

    const cliente = await prisma.cliente.create({ data: removeUndefined(dados) });
    return { cliente };
}

// --- READ ---
interface IListarClientesRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    ativo?: boolean | undefined;
    tipo?: "F" | "J" | undefined;
}

export async function listarClientesUseCase({
    pagina, limite, busca, ativo, tipo,
}: IListarClientesRequest) {
    const documentoBusca = busca ? somenteDigitos(busca) : "";

    const where = {
        ...(ativo !== undefined ? { ativo } : {}),
        ...(tipo ? { tipo } : {}),
        ...(busca
            ? {
                OR: [
                    { nome: { contains: busca, mode: "insensitive" as const } },
                    { email: { contains: busca, mode: "insensitive" as const } },
                    ...(documentoBusca ? [{ cpfCnpj: { contains: documentoBusca } }] : []),
                ],
            }
            : {}),
    };

    const [itens, total] = await prisma.$transaction([
        prisma.cliente.findMany({
            where,
            include: { _count: { select: { ordensServico: true } } },
            orderBy: { nome: "asc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.cliente.count({ where }),
    ]);

    return {
        itens: itens.map(({ _count, ...cliente }) => ({ ...cliente, quantidadeOs: _count.ordensServico })),
        total,
        pagina,
        limite,
    };
}

// --- READ (um) ---
export async function buscarClienteUseCase(
    { id }: { id: string },
): Promise<IClienteResponse> {
    const cliente = await prisma.cliente.findUnique({ where: { id } });
    if (!cliente) throw new ClienteNaoEncontradoError();

    return { cliente };
}

// --- UPDATE ---
interface IAtualizarClienteRequest extends IDadosCliente {
    id: string;
    ativo?: boolean | undefined;
}

export async function atualizarClienteUseCase({
    id, ...campos
}: IAtualizarClienteRequest): Promise<IClienteResponse> {
    const existente = await prisma.cliente.findUnique({ where: { id } });
    if (!existente) throw new ClienteNaoEncontradoError();

    // valida o par tipo + documento já considerando o que não veio no PATCH
    const tipoFinal = campos.tipo ?? existente.tipo;
    const documentoFinal = campos.cpfCnpj !== undefined ? campos.cpfCnpj : existente.cpfCnpj;
    validarCoerenciaDocumento(tipoFinal, documentoFinal);

    if (campos.cpfCnpj && campos.cpfCnpj !== existente.cpfCnpj) {
        const documentoEmUso = await prisma.cliente.findFirst({
            where: { cpfCnpj: campos.cpfCnpj, id: { not: id } },
        });
        if (documentoEmUso) throw new ClienteJaExisteError();
    }

    const cliente = await prisma.cliente.update({
        where: { id },
        data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
    });

    return { cliente };
}

// --- DELETE ---
export async function excluirClienteUseCase({ id }: { id: string }): Promise<void> {
    const existente = await prisma.cliente.findUnique({ where: { id } });
    if (!existente) throw new ClienteNaoEncontradoError();

    const [equipamentos, ordensServico, vendas, notificacoes] = await Promise.all([
        prisma.equipamento.count({ where: { clienteId: id } }),
        prisma.ordemServico.count({ where: { clienteId: id } }),
        prisma.venda.count({ where: { clienteId: id } }),
        prisma.notificacao.count({ where: { clienteId: id } }),
    ]);
    if (equipamentos + ordensServico + vendas + notificacoes > 0) throw new ClienteEmUsoError();

    await prisma.cliente.delete({ where: { id } });
}
