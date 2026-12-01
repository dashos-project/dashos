import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import {
    ClienteInativoError,
    EquipamentoDeOutroClienteError,
    EquipamentoInativoError,
    OsNaoEditavelError,
    PrazoInvalidoError,
    TecnicoInvalidoError,
    TecnicoNaoAtribuidoError,
} from "../../../errors/ordem-servico-errors.js";
import { ClienteNaoEncontradoError } from "../../../errors/cliente-errors.js";
import { EquipamentoNaoEncontradoError } from "../../../errors/equipamento-erros.js";
import type { IContextoOs } from "./carregar-contexto.js";
import { itensEditaveis } from "./fluxo-status.js";
import { registrarHistorico } from "./registrar-historico.js";

const PERFIS_TECNICOS = ["técnico", "admin"];

// técnico responsável: usuário ATIVO com perfil Tecnico ou Admin
export async function validarTecnico(tx: Prisma.TransactionClient, tecnicoId: string) {
    const usuario = await tx.usuario.findUnique({
        where: { id: tecnicoId },
        select: { id: true, nomeCompleto: true, ativo: true, perfil: { select: { nome: true } } },
    });
    if (!usuario || !usuario.ativo || !PERFIS_TECNICOS.includes(usuario.perfil.nome.toLowerCase())) {
        throw new TecnicoInvalidoError();
    }
    return usuario;
}

export function validarPrazoFuturo(prazo: Date | null | undefined) {
    if (prazo && prazo.getTime() <= Date.now()) throw new PrazoInvalidoError();
}

// cliente ativo + equipamento ativo e pertencente a esse cliente (coerência exigida pelo schema)
export async function validarClienteEEquipamento(
    tx: Prisma.TransactionClient,
    clienteId: string,
    equipamentoId: string,
) {
    const cliente = await tx.cliente.findUnique({ where: { id: clienteId } });
    if (!cliente) throw new ClienteNaoEncontradoError();
    if (!cliente.ativo) throw new ClienteInativoError();

    const equipamento = await tx.equipamento.findUnique({
        where: { id: equipamentoId },
        include: { tipoEquipamento: true },
    });
    if (!equipamento) throw new EquipamentoNaoEncontradoError();
    if (!equipamento.ativo) throw new EquipamentoInativoError();
    if (equipamento.clienteId !== cliente.id) throw new EquipamentoDeOutroClienteError();

    return { cliente, equipamento };
}

// serviços/peças só mudam nas etapas permitidas (ver itensEditaveis em fluxo-status.ts)
export function garantirItensEditaveis(contexto: IContextoOs) {
    if (!itensEditaveis(contexto.exigeOrcamento, contexto.etapa)) {
        throw new OsNaoEditavelError(contexto.os.statusOs.nome);
    }
}

// garante técnico responsável para ações técnicas (diagnóstico/manutenção).
// se `tecnicoId` vier na requisição, associa na mesma transação; senão exige que já exista um.
export async function garantirTecnico(
    tx: Prisma.TransactionClient,
    contexto: IContextoOs,
    usuarioId: string,
    tecnicoId?: string | undefined,
) {
    if (tecnicoId && tecnicoId !== contexto.os.tecnicoId) {
        const tecnico = await validarTecnico(tx, tecnicoId);
        await tx.ordemServico.update({
            where: { id: contexto.os.id },
            data: { tecnicoId, dtAtualizacao: new Date() },
        });
        await registrarHistorico(tx, {
            osId: contexto.os.id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "tecnico_associado",
            observacao: `Técnico responsável: ${tecnico.nomeCompleto}.`,
        });
        return;
    }
    if (!contexto.os.tecnicoId) throw new TecnicoNaoAtribuidoError();
}
