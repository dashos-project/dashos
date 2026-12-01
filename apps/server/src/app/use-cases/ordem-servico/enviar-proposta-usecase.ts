import {
    AcaoNaoPermitidaNoStatusError,
    ClienteSemContatoError,
    DecisaoRecusaNaoAutorizadaError,
    FluxoSemOrcamentoError,
    MotivoAlteracaoObrigatorioError,
    OrcamentoSemItensError,
    SemAlteracoesParaEnviarError,
} from "../../errors/ordem-servico-errors.js";
import { dinheiro } from "../../../lib/utils/dinheiro.js";
import { garantirEstoqueDasPecas } from "./shared/estoque-pecas.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { etapaDeAprovacao } from "./shared/fluxo-status.js";
import { mudarStatus } from "./shared/mudar-status.js";
import { registrarDecisaoRecusa, registrarProposta, SITUACAO_PROPOSTA, ultimaProposta } from "./shared/propostas.js";
import { cicloDeReaprovacaoAtivo, contarItensPendentes } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { SITUACAO_ITEM, SITUACOES_NO_VALOR_PROPOSTO } from "./shared/situacao-item.js";

export type CanalProposta = "whatsapp" | "email" | "sms";

interface IEnviarPropostaRequest {
    id: string;
    usuarioId: string;
    perfilNome: string | undefined;
    canal: CanalProposta;
    motivo?: string | undefined; // motivo da alteração (obrigatório numa reaprovação)
}

function formatar(valor: { toFixed(casas: number): string }) {
    return `R$ ${valor.toFixed(2)}`;
}

// Em diagnóstico → Ag. Aprovação (envio) ou reenvio quando já aguarda aprovação. Na reaprovação (alteração de um
// escopo já acordado, inclusive a aprovação excepcional da OS sem orçamento), a mensagem destaca o valor anterior,
// o novo valor e os itens alterados. Cada envio registra uma nova versão da proposta (tb_proposta_os).
// NÃO envia nada de verdade: grava uma notificação "pendente" (tb_notificacao) com a mensagem pronta
// para a futura integração de comunicação (WhatsApp/e-mail/SMS).
export async function enviarPropostaUseCase({ id, usuarioId, perfilNome, canal, motivo }: IEnviarPropostaRequest) {
    const { detalhe, resultado } = await executarEmOs(id, async (tx, contexto) => {
        const aprovacao = etapaDeAprovacao(contexto.exigeOrcamento);
        if (!contexto.exigeOrcamento && contexto.etapa !== aprovacao) throw new FluxoSemOrcamentoError();
        if (contexto.etapa !== "diagnostico" && contexto.etapa !== aprovacao) {
            throw new AcaoNaoPermitidaNoStatusError("enviar proposta", contexto.os.statusOs.nome);
        }

        const reaprovacao = cicloDeReaprovacaoAtivo(contexto);
        const motivoAlteracao = motivo?.trim() || null;
        if (reaprovacao) {
            if ((await contarItensPendentes(tx, id)) === 0) throw new SemAlteracoesParaEnviarError();
            if (!motivoAlteracao) throw new MotivoAlteracaoObrigatorioError();
        }
        // a proposta só é enviada se o estoque atende às peças; na reaprovação parte delas pode já ter sido baixada,
        // e a comparação considera só as que ainda não foram
        await garantirEstoqueDasPecas(tx, id);

        // depois de uma recusa, enviar uma nova versão é uma das decisões reservadas ao Admin
        const anterior = await ultimaProposta(tx, id);
        const respondeRecusa = anterior?.situacao === SITUACAO_PROPOSTA.recusada && anterior.decisaoRecusa === null;
        if (respondeRecusa && perfilNome !== "Admin") throw new DecisaoRecusaNaoAutorizadaError();

        const noValor = { osId: id, situacao: { in: SITUACOES_NO_VALOR_PROPOSTO } };
        const servicos = await tx.itemServicoOs.findMany({ where: noValor, include: { tipoServico: { select: { nome: true } } } });
        const pecas = await tx.pecaPorOs.findMany({ where: noValor, include: { peca: { select: { nome: true } } } });
        const removidos = reaprovacao
            ? [
                ...(await tx.itemServicoOs.findMany({ where: { osId: id, situacao: SITUACAO_ITEM.remocaoPendente }, include: { tipoServico: { select: { nome: true } } } }))
                    .map((s) => s.tipoServico.nome),
                ...(await tx.pecaPorOs.findMany({ where: { osId: id, situacao: SITUACAO_ITEM.remocaoPendente }, include: { peca: { select: { nome: true } } } }))
                    .map((p) => `Peça ${p.peca.nome}`),
            ]
            : [];
        const cliente = await tx.cliente.findUniqueOrThrow({ where: { id: contexto.os.clienteId } });
        if (servicos.length === 0 || contexto.os.valorTotal.lte(0)) throw new OrcamentoSemItensError();

        const contato = canal === "email" ? cliente.email : (cliente.tel1 ?? cliente.tel2);
        if (!contato) throw new ClienteSemContatoError(canal);

        const codigo = contexto.os.codigo;
        const novo = (situacao: string) => (situacao === SITUACAO_ITEM.inclusaoPendente ? " [novo]" : "");
        const valorAnterior = reaprovacao ? contexto.os.valorAprovado : null;
        const linhasValor = valorAnterior
            ? [
                `Valor aprovado anteriormente: ${formatar(valorAnterior)}`,
                `Novo valor: ${formatar(contexto.os.valorTotal)} (diferença: ${formatar(dinheiro(contexto.os.valorTotal.minus(valorAnterior)))})`,
            ]
            : [`Total: ${formatar(contexto.os.valorTotal)}`];
        const mensagem = [
            reaprovacao
                ? `Olá, ${cliente.nome}! O orçamento da ${codigo} precisou ser atualizado: ${motivoAlteracao}`
                : `Olá, ${cliente.nome}! Segue o orçamento da ${codigo}:`,
            ...servicos.map((s) => `• ${s.tipoServico.nome} (${s.quantidade}x): ${formatar(s.valorTotal)}${novo(s.situacao)}`),
            ...pecas.map((p) => `• Peça ${p.peca.nome} (${p.qtd.toString()}x): ${p.cobrado ? formatar(p.valorTotal) : "sem cobrança"}${novo(p.situacao)}`),
            ...removidos.map((nome) => `• ${nome}: removido`),
            ...linhasValor,
            "Para aprovar ou recusar, responda esta mensagem.",
        ].join("\n");

        const notificacao = await tx.notificacao.create({
            data: {
                clienteId: cliente.id,
                tipo: "proposta_os",
                canal,
                titulo: `Proposta ${codigo}`,
                mensagem,
                statusEnvio: "pendente",
            },
            select: { id: true },
        });

        const reenvio = contexto.etapa === aprovacao;

        const dadosProposta = {
            valorOrcado: contexto.os.valorTotal,
            situacaoOrcamento: "enviado",
            aprovado: false,
            dataAprovacao: null,
        };

        let statusAtualId = contexto.os.statusOsId;
        if (reenvio) {
            await tx.ordemServico.update({ where: { id }, data: { ...dadosProposta, dtAtualizacao: new Date() } });
        } else {
            const destino = await mudarStatus(tx, {
                contexto,
                para: "aprovacao",
                usuarioId,
                observacao: "Proposta enviada ao cliente; aguardando aprovação.",
                dados: dadosProposta,
            });
            statusAtualId = destino.id;
        }

        if (respondeRecusa && anterior) await registrarDecisaoRecusa(tx, anterior.id, "reenviar", motivoAlteracao);
        const proposta = await registrarProposta(tx, {
            osId: id,
            usuarioId,
            canal,
            reaprovacao,
            valorAnterior,
            motivo: motivoAlteracao,
        });

        await registrarHistorico(tx, {
            osId: id,
            statusOsId: statusAtualId,
            usuarioId,
            evento: reenvio ? "proposta_reenviada" : "proposta_enviada",
            observacao: `Proposta v${proposta.versao} de ${formatar(contexto.os.valorTotal)} preparada para envio por ${canal}.`
                + (motivoAlteracao ? ` Motivo: ${motivoAlteracao}` : ""),
        });
        return { notificacaoId: notificacao.id, canal, statusEnvio: "pendente" as const, versao: proposta.versao };
    });
    return { ...detalhe, proposta: resultado };
}
