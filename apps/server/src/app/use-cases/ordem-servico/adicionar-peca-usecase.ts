import { PecaJaNaOsError } from "../../errors/peca-por-os-errors.js";
import { adicionarPecaOsUseCase, carregarPecaAtiva, definirCobrancaPeca } from "../peca-por-os/adicionar-peca-os-usecase.js";
import { aposAlterarItens } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { itensExigemReaprovacao } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";
import { garantirItensEditaveis } from "./shared/validacoes.js";

interface IAdicionarPecaRequest {
    id: string;
    usuarioId: string;
    pecaId: string;
    quantidade: number;
    cobrar: boolean;
    valorUnitario?: number | undefined; // omitido → preço de venda da peça
    justificativa?: string | null | undefined;
    // peça sem cobrança que muda o escopo acordado: com o escopo travado, também aguarda a aprovação do cliente
    exigeAprovacao?: boolean | undefined;
}

// seleciona uma peça do estoque para a OS. O estoque só é baixado quando a peça é usada na etapa atual (execução em
// diante): em OS com orçamento a peça é apenas "necessária" até o cliente aprovar. Com o escopo já acordado, uma peça
// cobrada fica pendente de aprovação; uma peça sem cobrança não altera o valor e entra direto (registrada no histórico),
// salvo quando o usuário indica que ela muda o escopo autorizado (`exigeAprovacao`).
export async function adicionarPecaUseCase({ id, usuarioId, pecaId, quantidade, exigeAprovacao = false, ...cobranca }: IAdicionarPecaRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        garantirItensEditaveis(contexto);
        const travado = itensExigemReaprovacao(contexto);

        const existentes = await tx.pecaPorOs.findMany({ where: { osId: id, pecaId } });
        if (existentes.some((l) => l.situacao !== SITUACAO_ITEM.remocaoPendente)) throw new PecaJaNaOsError();

        // a mesma peça, quantidade e cobrança de uma remoção pendente: a alteração é desfeita, não há item novo
        const peca = await carregarPecaAtiva(tx, pecaId);
        const cobrancaDefinida = definirCobrancaPeca(peca, cobranca);
        const removida = existentes.find((l) =>
            l.qtd.equals(quantidade) && l.cobrado === cobrancaDefinida.cobrado && l.valUniCobrado.equals(cobrancaDefinida.valorUnitario));
        if (removida) {
            await tx.pecaPorOs.update({ where: { id: removida.id }, data: { situacao: SITUACAO_ITEM.vigente } });
            await registrarHistorico(tx, {
                osId: id,
                statusOsId: contexto.os.statusOsId,
                usuarioId,
                evento: "peca_restaurada",
                observacao: `${peca.nome}: remoção pendente desfeita (mesma peça, quantidade e valor).`,
            });
            await aposAlterarItens(tx, contexto, usuarioId);
            return;
        }

        const pendente = travado && (cobrancaDefinida.cobrado || exigeAprovacao);
        const situacao = pendente ? SITUACAO_ITEM.inclusaoPendente : SITUACAO_ITEM.vigente;
        const usoImediato = contexto.etapa === "execucao" || contexto.etapa === "pagamento" || contexto.etapa === "entrega";
        const { cobrado, valorUnitario } = await adicionarPecaOsUseCase(tx, {
            osId: id,
            codigoOs: contexto.os.codigo,
            usuarioId,
            pecaId,
            quantidade,
            ...cobranca,
            situacao,
            baixarEstoque: !pendente && usoImediato,
        });
        const valor = cobrado ? `${quantidade} x R$ ${valorUnitario.toFixed(2)}` : `${quantidade} un., sem cobrança`;
        const justificativa = cobrancaDefinida.justificativa ? ` Justificativa: ${cobrancaDefinida.justificativa}` : "";
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "peca_adicionada",
            observacao: `${peca.nome}: ${valor}${pendente ? " (aguardando aprovação do cliente)" : ""}.${justificativa}`,
        });
        await aposAlterarItens(tx, contexto, usuarioId);
    });
    return detalhe;
}
