import { dinheiro } from "../../../lib/utils/dinheiro.js";
import {
    AcaoNaoPermitidaNoStatusError,
    FluxoSemOrcamentoError,
    PropostaNaoEnviadaError,
} from "../../errors/ordem-servico-errors.js";
import { baixarEstoqueOsUseCase } from "../peca-por-os/baixar-estoque-os-usecase.js";
import { sincronizarVendaDaOs } from "../venda/shared/venda-da-os.js";
import { recalcularTotais, valorDevido } from "./shared/calcular-totais.js";
import { etapaDeRetorno, type IContextoOs } from "./shared/carregar-contexto.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import {
    etapaAposReaprovacao,
    etapaAposReaprovacaoAprovada,
    etapaDeAprovacao,
    EVENTO_REAPROVACAO_APROVADA,
    EVENTO_REAPROVACAO_APROVADA_RETORNO,
} from "./shared/fluxo-status.js";
import { mudarStatus } from "./shared/mudar-status.js";
import { decidirPropostaEnviada, SITUACAO_PROPOSTA } from "./shared/propostas.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";
import { cicloDeReaprovacaoAtivo, consolidarItensPendentes } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import type { Prisma } from "../../../lib/prisma/generated/prisma/client.js";

interface IAprovarOrcamentoRequest {
    id: string;
    usuarioId: string;
    observacao?: string | null | undefined;
}

async function possuiInclusoesPendentes(tx: Prisma.TransactionClient, osId: string) {
    const where = { osId, situacao: SITUACAO_ITEM.inclusaoPendente };
    return (await tx.itemServicoOs.count({ where })) + (await tx.pecaPorOs.count({ where })) > 0;
}

// Nova versão aprovada após uma alteração do escopo já acordado: os itens pendentes são consolidados e o valor aprovado
// passa a ser o da nova versão. Com serviço ou peça incluídos, a OS volta a aguardar o início da execução (com
// orçamento: Ag. Execução; sem orçamento: OS Aberta) e a manutenção precisa ser iniciada de novo; sem inclusões, retoma
// a etapa de origem e a manutenção já iniciada continua valendo. Pagamentos já recebidos são preservados: a diferença a
// maior é cobrada normalmente e a diferença a menor vira crédito a devolver por reembolso.
async function aprovarReaprovacao(tx: Prisma.TransactionClient, contexto: IContextoOs, usuarioId: string, observacao: string | null) {
    const id = contexto.os.id;
    const valorAnterior = contexto.os.valorAprovado;
    const reiniciaExecucao = await possuiInclusoesPendentes(tx, id);
    const para = etapaAposReaprovacaoAprovada(contexto.exigeOrcamento, reiniciaExecucao, etapaDeRetorno(contexto));
    const voltaAoInicio = para === etapaAposReaprovacao(contexto.exigeOrcamento);
    await consolidarItensPendentes(tx, contexto, usuarioId);
    const { valorTotal } = await recalcularTotais(tx, id);

    const destino = await mudarStatus(tx, {
        contexto,
        para,
        usuarioId,
        reaprovacao: true,
        observacao: observacao ?? (voltaAoInicio
            ? "Nova proposta aprovada pelo cliente; OS aguardando o início da execução."
            : "Nova proposta aprovada pelo cliente; a OS retomou a etapa anterior."),
        dados: {
            aprovado: true,
            dataAprovacao: new Date(),
            valorAprovado: valorTotal,
            situacaoOrcamento: "aprovado",
            statusRetornoId: null,
            ...(voltaAoInicio ? { dataConclusao: null } : {}), // o serviço volta a ser executado
            valorPago: contexto.os.valorPago.gt(valorTotal) ? valorTotal : contexto.os.valorPago,
        },
    });
    const diferenca = valorAnterior ? dinheiro(valorTotal.minus(valorAnterior)) : null;
    await registrarHistorico(tx, {
        osId: id,
        statusOsId: destino.id,
        usuarioId,
        evento: voltaAoInicio ? EVENTO_REAPROVACAO_APROVADA : EVENTO_REAPROVACAO_APROVADA_RETORNO,
        observacao: valorAnterior && diferenca
            ? `Nova proposta aprovada: R$ ${valorAnterior.toFixed(2)} → R$ ${valorTotal.toFixed(2)} (diferença R$ ${diferenca.toFixed(2)}).`
            : `Nova proposta aprovada: R$ ${valorTotal.toFixed(2)}.`,
    });

    const os = await tx.ordemServico.findUniqueOrThrow({ where: { id }, select: { valorTotal: true, valorAprovado: true, valorPago: true } });
    await sincronizarVendaDaOs(tx, {
        osId: id,
        valorDevido: valorDevido(os, contexto.exigeOrcamento),
        valorPago: contexto.os.valorPago,
        permitirCredito: true,
    });
    if (contexto.exigeOrcamento) await baixarEstoqueOsUseCase(tx, { osId: id, codigoOs: contexto.os.codigo, usuarioId });
}

// Ag. Aprovação → Ag. Execução. Congela o valor aprovado (valorAprovado = total da proposta enviada)
// e baixa as peças do estoque. Só aprova a proposta VIGENTE (enviada e não alterada depois).
// Também conclui a reaprovação (inclusive a aprovação excepcional da OS sem orçamento, em Ag. Reaprovação).
export async function aprovarOrcamentoUseCase({ id, usuarioId, observacao }: IAprovarOrcamentoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        const aprovacao = etapaDeAprovacao(contexto.exigeOrcamento);
        if (!contexto.exigeOrcamento && contexto.etapa !== aprovacao) throw new FluxoSemOrcamentoError();
        if (contexto.etapa !== aprovacao) {
            throw new AcaoNaoPermitidaNoStatusError("aprovar orçamento", contexto.os.statusOs.nome);
        }
        if (
            contexto.os.situacaoOrcamento !== "enviado" ||
            !contexto.os.valorOrcado ||
            !contexto.os.valorOrcado.equals(contexto.os.valorTotal)
        ) {
            throw new PropostaNaoEnviadaError();
        }

        await decidirPropostaEnviada(tx, id, { situacao: SITUACAO_PROPOSTA.aprovada, usuarioId });
        if (cicloDeReaprovacaoAtivo(contexto)) {
            await aprovarReaprovacao(tx, contexto, usuarioId, observacao ?? null);
            return;
        }

        const destino = await mudarStatus(tx, {
            contexto,
            para: "aguardando_execucao",
            usuarioId,
            observacao: observacao ?? "Orçamento aprovado pelo cliente.",
            dados: {
                aprovado: true,
                dataAprovacao: new Date(),
                valorAprovado: contexto.os.valorTotal,
                situacaoOrcamento: "aprovado",
            },
        });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: destino.id,
            usuarioId,
            evento: "orcamento_aprovado",
            observacao: `Valor aprovado: R$ ${contexto.os.valorTotal.toFixed(2)}.`,
        });
        await baixarEstoqueOsUseCase(tx, { osId: id, codigoOs: contexto.os.codigo, usuarioId });
    });
    return detalhe;
}
