import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { EquipamentoComOsAbertaError, TrocaClienteEquipamentoBloqueadaError } from "../../errors/ordem-servico-errors.js";
import type { IContextoOs } from "./shared/carregar-contexto.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { etapaDoNome, etapaEncerrada } from "./shared/fluxo-status.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { validarClienteEEquipamento } from "./shared/validacoes.js";

interface IAtualizarOsRequest {
    id: string;
    usuarioId: string;
    // campos ausentes não são alterados
    clienteId?: string | undefined;
    equipamentoId?: string | undefined;
    problema?: string | undefined;
    acessorios?: string | null | undefined;
    observacoes?: string | null | undefined;
}

// A troca de cliente ou equipamento comprometeria vínculos já firmados com o cliente: proposta enviada, recebimentos
// ou a venda da OS. Até lá (na prática, até o envio do diagnóstico) ela é livre.
async function garantirTrocaPermitida(tx: Prisma.TransactionClient, contexto: IContextoOs) {
    const osId = contexto.os.id;
    if ((await tx.propostaOs.count({ where: { osId } })) > 0) {
        throw new TrocaClienteEquipamentoBloqueadaError("a OS já tem proposta enviada ao cliente");
    }
    if (contexto.os.valorPago.gt(0)) throw new TrocaClienteEquipamentoBloqueadaError("a OS já tem pagamento registrado");
    if ((await tx.venda.count({ where: { osId, status: { not: "cancelada" } } })) > 0) {
        throw new TrocaClienteEquipamentoBloqueadaError("a OS já tem venda vinculada");
    }
}

// mesma regra da abertura: o equipamento não pode estar em outra OS em andamento
async function garantirEquipamentoLivre(tx: Prisma.TransactionClient, equipamentoId: string, osId: string) {
    const outras = await tx.ordemServico.findMany({
        where: { equipamentoId, dataCancelamento: null, id: { not: osId } },
        include: { statusOs: true },
    });
    const emAndamento = outras.some((o) => {
        const etapa = etapaDoNome(o.statusOs.nome);
        return !(etapa && etapaEncerrada(etapa)) && !o.statusOs.terminal;
    });
    if (emAndamento) throw new EquipamentoComOsAbertaError();
}

// Edição dos dados de identificação da OS ativa (cliente, equipamento, problema relatado, acessórios e observações).
// Técnico, prazo, diagnóstico e itens têm operações próprias, com as regras de cada um.
export async function atualizarOsUseCase({ id, usuarioId, ...dados }: IAtualizarOsRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        const { os } = contexto;
        const clienteId = dados.clienteId ?? os.clienteId;
        const equipamentoId = dados.equipamentoId ?? os.equipamentoId;
        const alteracoes: string[] = [];
        const data: Prisma.OrdemServicoUncheckedUpdateInput = {};

        if (clienteId !== os.clienteId || equipamentoId !== os.equipamentoId) {
            await garantirTrocaPermitida(tx, contexto);
            const { cliente } = await validarClienteEEquipamento(tx, clienteId, equipamentoId);
            if (equipamentoId !== os.equipamentoId) {
                await garantirEquipamentoLivre(tx, equipamentoId, id);
                data.equipamentoId = equipamentoId;
                alteracoes.push("equipamento");
            }
            if (clienteId !== os.clienteId) {
                data.clienteId = clienteId;
                alteracoes.push(`cliente: ${cliente.nome}`);
            }
        }
        if (dados.problema !== undefined && dados.problema !== os.problema) {
            data.problema = dados.problema;
            alteracoes.push("problema relatado");
        }
        if (dados.acessorios !== undefined && (dados.acessorios || null) !== os.acessorios) {
            data.acessorios = dados.acessorios || null;
            alteracoes.push("acessórios");
        }
        if (dados.observacoes !== undefined && (dados.observacoes || null) !== os.observacoes) {
            data.observacoes = dados.observacoes || null;
            alteracoes.push("observações");
        }
        if (alteracoes.length === 0) return;

        await tx.ordemServico.update({ where: { id }, data: { ...data, dtAtualizacao: new Date() } });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: os.statusOsId,
            usuarioId,
            evento: "os_editada",
            observacao: `OS editada (${alteracoes.join("; ")}).`,
        });
    });
    return detalhe;
}
