import { dinheiro } from "../../../lib/utils/dinheiro.js";
import {
    ServicoDuplicadoError,
    TipoServicoInativoError,
    ValorServicoNaoInformadoError,
} from "../../errors/ordem-servico-errors.js";
import { TipoServicoNaoEncontradoError } from "../../errors/tipo-servico-errors.js";
import { aposAlterarItens } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { itensExigemReaprovacao } from "./shared/reaprovacao.js";
import { registrarHistorico } from "./shared/registrar-historico.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";
import { garantirItensEditaveis } from "./shared/validacoes.js";

interface IAdicionarServicoRequest {
    id: string;
    usuarioId: string;
    tipoServicoId: number;
    descricao?: string | null | undefined;
    valorUni?: number | undefined; // omitido → preço base do tipo de serviço
    quantidade: number;
}

// Com o escopo já acordado com o cliente, todo serviço novo (mesmo sem custo) altera o escopo: fica pendente de
// aprovação. Adicionar de volta o mesmo serviço de uma remoção pendente (mesma quantidade e valor) desfaz a remoção.
export async function adicionarServicoUseCase({
    id, usuarioId, tipoServicoId, descricao, valorUni, quantidade,
}: IAdicionarServicoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        garantirItensEditaveis(contexto);

        const tipoServico = await tx.tipoServico.findUnique({ where: { id: tipoServicoId } });
        if (!tipoServico) throw new TipoServicoNaoEncontradoError();
        if (!tipoServico.ativo) throw new TipoServicoInativoError(tipoServico.nome);

        const existentes = await tx.itemServicoOs.findMany({ where: { osId: id, tipoServicoId } });
        if (existentes.some((i) => i.situacao !== SITUACAO_ITEM.remocaoPendente)) throw new ServicoDuplicadoError();

        const base = valorUni ?? (tipoServico.precoBase !== null ? tipoServico.precoBase.toString() : undefined);
        if (base === undefined) throw new ValorServicoNaoInformadoError(tipoServico.nome);
        const unitario = dinheiro(base);

        const removido = existentes.find((i) => i.quantidade === quantidade && i.valorUni.equals(unitario));
        if (removido) {
            await tx.itemServicoOs.update({ where: { id: removido.id }, data: { situacao: SITUACAO_ITEM.vigente } });
            await registrarHistorico(tx, {
                osId: id,
                statusOsId: contexto.os.statusOsId,
                usuarioId,
                evento: "servico_restaurado",
                observacao: `${tipoServico.nome}: remoção pendente desfeita (mesmo serviço, quantidade e valor).`,
            });
            await aposAlterarItens(tx, contexto, usuarioId);
            return;
        }

        const pendente = itensExigemReaprovacao(contexto);
        await tx.itemServicoOs.create({
            data: {
                osId: id,
                tipoServicoId,
                descricao: descricao ?? null,
                valorUni: unitario,
                quantidade,
                valorTotal: dinheiro(unitario.times(quantidade)),
                situacao: pendente ? SITUACAO_ITEM.inclusaoPendente : SITUACAO_ITEM.vigente,
            },
        });
        await registrarHistorico(tx, {
            osId: id,
            statusOsId: contexto.os.statusOsId,
            usuarioId,
            evento: "servico_adicionado",
            observacao: `${tipoServico.nome}: ${quantidade} x R$ ${unitario.toFixed(2)}${pendente ? " (aguardando aprovação do cliente)" : ""}.`,
        });
        await aposAlterarItens(tx, contexto, usuarioId);
    });
    return detalhe;
}
