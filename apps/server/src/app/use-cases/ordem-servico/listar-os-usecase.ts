import { prisma } from "../../../lib/prisma/prisma.js";
import { statusDoTipo, tipoExigeOrcamento } from "./shared/carregar-contexto.js";
import { etapaDoNome } from "./shared/fluxo-status.js";

const MIN_DIGITOS_BUSCA = 3;
// maior valor da coluna ods_numero (INTEGER); CPF e telefones digitados na busca passam desse limite
const MAX_NUMERO_OS = 2_147_483_647;

interface IListarOsRequest {
    pagina: number;
    limite: number;
    busca?: string | undefined;
    statusOsId?: number | undefined;
    tipoOsId?: number | undefined;
    tecnicoId?: string | undefined;
    clienteId?: string | undefined;
    equipamentoId?: string | undefined;
}

export async function listarOsUseCase({
    pagina, limite, busca, statusOsId, tipoOsId, tecnicoId, clienteId, equipamentoId,
}: IListarOsRequest) {
    // busca: código ou número da OS (ex.: "12" ou "OS-000012"), nome, CPF/CNPJ ou telefone do cliente, modelo ou
    // série/IMEI do equipamento. CPF/CNPJ e telefones são comparados só pelos dígitos, com ou sem formatação.
    const numeroBusca = busca ? Number(busca.replace(/^os-?/i, "")) : NaN;
    const digitosBusca = busca?.replace(/\D/g, "") ?? "";
    const clientesPorDocumento = digitosBusca.length >= MIN_DIGITOS_BUSCA
        ? (await prisma.$queryRaw<{ id: string }[]>`
            SELECT cli_id AS id FROM tb_cliente
             WHERE regexp_replace(coalesce(cli_cpf_cnpj, ''), '[^0-9]', '', 'g') LIKE ${`%${digitosBusca}%`}
                OR regexp_replace(coalesce(cli_tel_1, ''), '[^0-9]', '', 'g') LIKE ${`%${digitosBusca}%`}
                OR regexp_replace(coalesce(cli_tel_2, ''), '[^0-9]', '', 'g') LIKE ${`%${digitosBusca}%`}`).map((c) => c.id)
        : [];
    const where = {
        ...(statusOsId ? { statusOsId } : {}),
        ...(tipoOsId ? { statusOs: { tipoOsId } } : {}),
        ...(tecnicoId ? { tecnicoId } : {}),
        ...(clienteId ? { clienteId } : {}),
        ...(equipamentoId ? { equipamentoId } : {}),
        ...(busca
            ? {
                OR: [
                    ...(Number.isInteger(numeroBusca) && numeroBusca > 0 && numeroBusca <= MAX_NUMERO_OS ? [{ numero: numeroBusca }] : []),
                    { codigo: { contains: busca, mode: "insensitive" as const } },
                    ...(clientesPorDocumento.length > 0 ? [{ clienteId: { in: clientesPorDocumento } }] : []),
                    { cliente: { nome: { contains: busca, mode: "insensitive" as const } } },
                    { equipamento: { modelo: { contains: busca, mode: "insensitive" as const } } },
                    { equipamento: { serieImei: { contains: busca, mode: "insensitive" as const } } },
                ],
            }
            : {}),
    };

    const statusOs = await prisma.statusOs.findMany({ select: { id: true, nome: true } });
    const idsPorEtapa = new Map<string, number[]>();
    for (const status of statusOs) {
        const etapa = etapaDoNome(status.nome);
        if (!etapa) continue;
        idsPorEtapa.set(etapa, [...(idsPorEtapa.get(etapa) ?? []), status.id]);
    }

    const idsAbertas = [...idsPorEtapa.entries()]
        .filter(([etapa]) => etapa !== "finalizado" && etapa !== "cancelado")
        .flatMap(([, ids]) => ids);
    const idsFinalizadas = idsPorEtapa.get("finalizado") ?? [];
    const agora = new Date();
    const inicioMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
    const inicioProximoMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + 1, 1));

    const [itens, total, abertas, emAtraso, emExecucao, aguardandoExecucao, concluidasNoMes] = await prisma.$transaction([
        prisma.ordemServico.findMany({
            where,
            include: {
                statusOs: true,
                tipoOs: { select: { id: true, nome: true } },
                cliente: { select: { id: true, nome: true, cpfCnpj: true, tel1: true, tel2: true } },
                equipamento: { select: { id: true, marca: true, modelo: true } },
                tecnico: { select: { id: true, nomeCompleto: true } },
            },
            orderBy: { dataAbertura: "desc" },
            skip: (pagina - 1) * limite,
            take: limite,
        }),
        prisma.ordemServico.count({ where }),
        prisma.ordemServico.count({ where: { statusOsId: { in: idsAbertas }, dataCancelamento: null } }),
        prisma.ordemServico.count({
            where: { statusOsId: { in: idsAbertas }, dataCancelamento: null, prazoAcordado: { lt: agora } },
        }),
        prisma.ordemServico.count({ where: { statusOsId: { in: idsPorEtapa.get("execucao") ?? [] }, dataCancelamento: null } }),
        prisma.ordemServico.count({ where: { statusOsId: { in: idsPorEtapa.get("aguardando_execucao") ?? [] }, dataCancelamento: null } }),
        prisma.ordemServico.count({
            where: {
                statusOsId: { in: idsFinalizadas },
                dataRetirada: { gte: inicioMes, lt: inicioProximoMes },
                dataCancelamento: null,
            },
        }),
    ]);

    // exigeOrcamento por tipo (uma consulta por tipo distinto da página)
    const tiposDaPagina = [...new Set(itens.map((o) => o.statusOs.tipoOsId))];
    const exigePorTipo = new Map<number, boolean>();
    for (const tipoOsId of tiposDaPagina) {
        exigePorTipo.set(tipoOsId, tipoExigeOrcamento(await statusDoTipo(prisma, tipoOsId)));
    }

    return {
        itens: itens.map((o) => ({
            id: o.id,
            codigo: o.codigo,
            numero: o.numero,
            dataCriacao: o.dataAbertura,
            tipo: {
                id: o.statusOs.tipoOsId,
                nome: o.tipoOs?.nome ?? null,
                exigeOrcamento: exigePorTipo.get(o.statusOs.tipoOsId) ?? false,
            },
            status: { id: o.statusOs.id, nome: o.statusOs.nome, etapa: etapaDoNome(o.statusOs.nome) },
            cliente: o.cliente,
            equipamento: o.equipamento,
            tecnico: o.tecnico,
            prazo: o.prazoAcordado,
            valorTotal: o.valorTotal,
            valorPago: o.valorPago,
        })),
        total,
        pagina,
        limite,
        resumo: { abertas, emAtraso, emExecucao, aguardandoExecucao, concluidasNoMes },
    };
}
