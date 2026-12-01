import { prisma } from "../../../../lib/prisma/prisma.js";
import { OrdemServicoNaoEncontradaError } from "../../../errors/ordem-servico-errors.js";
import { decimal, dinheiro } from "../../../../lib/utils/dinheiro.js";
import { creditoDaVenda } from "../../venda/shared/calcular-totais.js";
import { codigoVenda } from "../../venda/shared/numerar-venda.js";
import { ehStatusPago } from "../../venda/shared/registrar-pagamento.js";
import { saldoAPagar, valorDevido } from "./calcular-totais.js";
import { statusDoTipo, tipoExigeOrcamento } from "./carregar-contexto.js";
import {
    acoesDisponiveis,
    emCicloDeReaprovacao,
    escopoTravado,
    etapaDeAprovacao,
    etapaDoNome,
    itensEditaveis,
    manutencaoIniciadaNoCiclo,
} from "./fluxo-status.js";
import { SITUACAO_PROPOSTA } from "./propostas.js";
import { SITUACAO_ITEM } from "./situacao-item.js";

const usuarioResumo = { select: { id: true, nomeCompleto: true } } as const;

// monta a visão completa da OS (cabeçalho + abas Visão Geral / Diagnóstico / Histórico + ações).
// todos os totais vêm do banco (calculados no servidor); nada é recalculado no frontend.
export async function montarDetalheOs(id: string) {
    const os = await prisma.ordemServico.findUnique({
        where: { id },
        include: {
            statusOs: true,
            statusRetorno: { select: { id: true, nome: true } },
            tipoOs: true,
            cliente: true,
            equipamento: { include: { tipoEquipamento: true } },
            usuario: usuarioResumo,
            tecnico: { select: { id: true, nomeCompleto: true, telefone: true } },
            itensServicoOs: { include: { tipoServico: { select: { id: true, nome: true } } }, orderBy: { dataRegistro: "asc" } },
            pecasPorOs: { include: { peca: { select: { id: true, nome: true, cod: true, precoVenda: true } } }, orderBy: { dtRegistro: "asc" } },
            propostas: {
                include: { enviadaPor: usuarioResumo, decididaPor: usuarioResumo, viabilidadePor: usuarioResumo },
                orderBy: { versao: "desc" },
            },
            vendas: {
                where: { status: { not: "cancelada" } },
                select: {
                    id: true,
                    numero: true,
                    status: true,
                    valorTotal: true,
                    pagamentos: {
                        include: {
                            formaPagamento: { select: { id: true, nome: true } },
                            statusPagamento: { select: { id: true, nome: true } },
                        },
                        orderBy: { data: "asc" },
                    },
                    reembolsos: {
                        include: { formaPagamento: { select: { id: true, nome: true } }, usuario: usuarioResumo },
                        orderBy: { data: "asc" },
                    },
                },
                take: 1,
            },
            historicosStatusOs: {
                include: { statusOs: { select: { id: true, nome: true } }, usuario: usuarioResumo },
                orderBy: { dtAlteracao: "desc" },
            },
        },
    });
    if (!os) throw new OrdemServicoNaoEncontradaError();

    const statuses = await statusDoTipo(prisma, os.statusOs.tipoOsId);
    const exigeOrcamento = tipoExigeOrcamento(statuses);
    const etapa = etapaDoNome(os.statusOs.nome);

    const devido = valorDevido(os, exigeOrcamento);
    const saldo = saldoAPagar(devido, os.valorPago);

    // situação financeira da venda que cobra a OS (OS + produtos vendidos junto); sem venda, só a OS.
    // recebido = pagamentos válidos menos reembolsos (registrados à parte; os pagamentos não são alterados)
    const venda = os.vendas[0] ?? null;
    const pagamentosValidos = venda ? venda.pagamentos.filter((p) => ehStatusPago(p.statusPagamento.nome)) : [];
    const reembolsado = dinheiro((venda?.reembolsos ?? []).reduce((soma, r) => soma.plus(r.valor), decimal(0)));
    const recebido = dinheiro(pagamentosValidos.reduce((soma, p) => soma.plus(p.valorPago).minus(p.troco), decimal(0)).minus(reembolsado));
    const totalCobrado = venda && venda.status === "aberta" ? dinheiro(venda.valorTotal) : devido;
    const saldoFinanceiro = venda ? saldoAPagar(totalCobrado, recebido) : saldo;
    const creditoADevolver = venda && venda.status === "aberta" ? creditoDaVenda(totalCobrado, recebido) : decimal(0);

    const manutencaoIniciada = manutencaoIniciadaNoCiclo(os.historicosStatusOs);

    const escopo = { exigeOrcamento, statusRetornoId: os.statusRetornoId, valorAprovado: os.valorAprovado };
    const emReaprovacao = etapa ? emCicloDeReaprovacao({ ...escopo, etapa }) : false;
    const propostaAtual = os.propostas[0] ?? null;
    const aguardaDecisaoRecusa = propostaAtual?.situacao === SITUACAO_PROPOSTA.recusada && propostaAtual.decisaoRecusa === null;
    const naAprovacao = etapa === etapaDeAprovacao(exigeOrcamento);
    const pendentes = os.itensServicoOs.filter((i) => i.situacao !== SITUACAO_ITEM.vigente).length
        + os.pecasPorOs.filter((p) => p.situacao !== SITUACAO_ITEM.vigente).length;

    const acoes = etapa
        ? acoesDisponiveis({
            etapa,
            exigeOrcamento,
            situacaoOrcamento: os.situacaoOrcamento,
            manutencaoIniciada,
            possuiServicos: os.itensServicoOs.some((i) => i.situacao !== SITUACAO_ITEM.remocaoPendente),
            possuiSaldo: saldoFinanceiro.gt(0),
            possuiValor: totalCobrado.gt(0),
            emReaprovacao,
            propostaRecusada: naAprovacao && aguardaDecisaoRecusa,
            viavelSemAdicionais: propostaAtual?.viavelSemAdicionais ?? null,
            possuiCredito: creditoADevolver.gt(0),
            possuiRecebimento: recebido.gt(0),
        })
        : [];

    return {
        os: {
            id: os.id,
            codigo: os.codigo,
            numero: os.numero,
            dataCriacao: os.dataAbertura,
            tipo: { id: os.statusOs.tipoOsId, nome: os.tipoOs?.nome ?? null, exigeOrcamento },
            status: { id: os.statusOs.id, nome: os.statusOs.nome, etapa },
            prazo: os.prazoAcordado,
            prazoRetirada: os.prazoRetirada,
            cliente: { id: os.cliente.id, nome: os.cliente.nome },
            equipamento: {
                id: os.equipamento.id,
                tipo: os.equipamento.tipoEquipamento.descricao,
                marca: os.equipamento.marca,
                modelo: os.equipamento.modelo,
            },
            dataConclusao: os.dataConclusao,
            dataRetirada: os.dataRetirada,
            dataCancelamento: os.dataCancelamento,
            motivoCancelamento: os.motivoCancelamento,
        },
        visaoGeral: {
            tecnico: os.tecnico,
            abertaPor: os.usuario,
            problema: os.problema,
            observacoesInternas: os.observacoes,
            cliente: {
                id: os.cliente.id,
                nome: os.cliente.nome,
                tipo: os.cliente.tipo,
                cpfCnpj: os.cliente.cpfCnpj,
                telefone: os.cliente.tel1,
                telefone2: os.cliente.tel2,
                email: os.cliente.email,
                endereco: {
                    logradouro: os.cliente.logradouro,
                    numero: os.cliente.numero,
                    complemento: os.cliente.complemento,
                    bairro: os.cliente.bairro,
                    cidade: os.cliente.cidade,
                    estado: os.cliente.estado,
                    cep: os.cliente.cep,
                },
            },
            equipamento: {
                id: os.equipamento.id,
                tipo: os.equipamento.tipoEquipamento.descricao,
                modelo: os.equipamento.modelo,
                marca: os.equipamento.marca,
                cor: os.equipamento.cor,
                serieImei: os.equipamento.serieImei,
                acessorios: os.acessorios,
            },
        },
        diagnostico: {
            laudoTecnico: os.diagnostico,
            observacoesTecnicas: os.observacoesTecnicas,
            situacaoOrcamento: os.situacaoOrcamento,
            itensEditaveis: etapa ? itensEditaveis(exigeOrcamento, etapa) : false,
            // escopo já acordado: incluir itens cobrados ou remover itens exige nova aprovação do cliente
            escopoAprovado: etapa ? escopoTravado({ ...escopo, etapa }) : false,
            servicos: os.itensServicoOs.map((i) => ({
                id: i.id,
                tipoServicoId: i.tipoServicoId,
                nome: i.tipoServico.nome,
                descricao: i.descricao,
                valorUni: i.valorUni,
                quantidade: i.quantidade,
                valorTotal: i.valorTotal,
                situacao: i.situacao,
            })),
            pecas: os.pecasPorOs.map((p) => ({
                id: p.id,
                pecaId: p.pecaId,
                nome: p.peca.nome,
                cod: p.peca.cod,
                quantidade: p.qtd,
                valorUnitarioCobrado: p.valUniCobrado,
                valorTotal: p.valorTotal,
                estoqueBaixado: p.estoqueBaixado,
                cobrado: p.cobrado,
                justificativa: p.justificativa,
                precoVendaCadastrado: p.peca.precoVenda,
                situacao: p.situacao,
            })),
            totais: {
                maoDeObra: os.valorServicos,
                pecas: os.valorPecas,
                total: os.valorTotal,
                orcado: os.valorOrcado,
                aprovado: os.valorAprovado,
                pago: os.valorPago,
                devido,
                saldo,
            },
        },
        // ciclo de reaprovação: alteração do escopo acordado aguardando a decisão do cliente
        reaprovacao: {
            emAndamento: emReaprovacao,
            etapaRetorno: os.statusRetorno ? { id: os.statusRetorno.id, nome: os.statusRetorno.nome, etapa: etapaDoNome(os.statusRetorno.nome) } : null,
            valorAnterior: emReaprovacao ? os.valorAprovado : null,
            valorNovo: emReaprovacao ? os.valorTotal : null,
            diferenca: emReaprovacao && os.valorAprovado ? dinheiro(os.valorTotal.minus(os.valorAprovado)) : null,
            itensPendentes: pendentes,
        },
        // versões da proposta enviadas ao cliente (mais recente primeiro), com a decisão de cada uma
        propostas: os.propostas.map((p) => ({
            id: p.id,
            versao: p.versao,
            situacao: p.situacao,
            reaprovacao: p.reaprovacao,
            valorServicos: p.valorServicos,
            valorPecas: p.valorPecas,
            valorTotal: p.valorTotal,
            valorAnterior: p.valorAnterior,
            itens: p.itens,
            motivo: p.motivo,
            canal: p.canal,
            dataEnvio: p.dtEnvio,
            enviadaPor: p.enviadaPor,
            dataDecisao: p.dtDecisao,
            decididaPor: p.decididaPor,
            motivoRecusa: p.motivoRecusa,
            decisaoRecusa: p.decisaoRecusa,
            decisaoObservacao: p.decisaoObservacao,
            dataDecisaoRecusa: p.dtDecisaoRecusa,
            viabilidade: p.viavelSemAdicionais === null
                ? null
                : {
                    viavel: p.viavelSemAdicionais,
                    justificativa: p.viabilidadeJustificativa,
                    avaliadaPor: p.viabilidadePor,
                    data: p.dtViabilidade,
                },
        })),
        // venda que cobra a OS (aberta no primeiro pagamento ou ao marcar como pronta); pagamentos e produtos extras ficam nela
        venda: venda
            ? {
                id: venda.id,
                codigo: codigoVenda(venda.numero),
                status: venda.status,
                valorTotal: venda.valorTotal,
            }
            : null,
        // resumo calculado no servidor a partir dos pagamentos da venda (valor = recebido líquido de troco e reembolsos)
        financeiro: {
            valorOs: devido,
            valorProdutos: totalCobrado.gt(devido) ? dinheiro(totalCobrado.minus(devido)) : decimal(0),
            total: totalCobrado,
            recebido,
            saldo: saldoFinanceiro,
            reembolsado,
            creditoADevolver,
            pagamentos: (venda?.pagamentos ?? []).map((p) => ({
                id: p.id,
                formaPagamento: p.formaPagamento,
                status: p.statusPagamento,
                valido: ehStatusPago(p.statusPagamento.nome),
                valor: dinheiro(p.valorPago.minus(p.troco)),
                valorRecebido: p.valorPago,
                troco: p.troco,
                parcelas: p.parcelas,
                data: p.data,
            })),
            reembolsos: (venda?.reembolsos ?? []).map((r) => ({
                id: r.id,
                formaPagamento: r.formaPagamento,
                valor: r.valor,
                motivo: r.motivo,
                usuario: r.usuario,
                data: r.data,
            })),
        },
        historico: os.historicosStatusOs.map((h) => ({
            id: h.id,
            evento: h.evento,
            status: { ...h.statusOs, etapa: etapaDoNome(h.statusOs.nome) },
            observacao: h.observacao,
            usuario: h.usuario,
            data: h.dtAlteracao,
        })),
        acoes: { disponiveis: acoes, podeCancelar: acoes.includes("cancelar") },
    };
}

export type DetalheOs = Awaited<ReturnType<typeof montarDetalheOs>>;
