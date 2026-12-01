import {
    AcaoNaoPermitidaNoStatusError,
    OsComOrcamentoSemAprovacaoError,
    ServicosObrigatoriosError,
} from "../../errors/ordem-servico-errors.js";
import { baixarEstoqueOsUseCase } from "../peca-por-os/baixar-estoque-os-usecase.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { mudarStatus } from "./shared/mudar-status.js";
import { SITUACAO_ITEM } from "./shared/situacao-item.js";

interface IIniciarExecucaoRequest {
    id: string;
    usuarioId: string;
}

// Sem orçamento: OS Aberta → Em execução. Com orçamento: Ag. Execução → Em execução (só depois da
// aprovação do cliente). Ao entrar em execução as peças ainda pendentes são baixadas do estoque.
export async function iniciarExecucaoUseCase({ id, usuarioId }: IIniciarExecucaoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        const etapaOrigem = contexto.exigeOrcamento ? "aguardando_execucao" : "aberta";
        if (contexto.exigeOrcamento && ["aberta", "diagnostico", "aprovacao"].includes(contexto.etapa)) {
            throw new OsComOrcamentoSemAprovacaoError();
        }
        if (contexto.etapa !== etapaOrigem) {
            throw new AcaoNaoPermitidaNoStatusError("iniciar execução", contexto.os.statusOs.nome);
        }

        const servicos = await tx.itemServicoOs.count({ where: { osId: id, situacao: { not: SITUACAO_ITEM.remocaoPendente } } });
        if (servicos === 0) throw new ServicosObrigatoriosError();

        await mudarStatus(tx, { contexto, para: "execucao", usuarioId, observacao: "OS encaminhada para execução." });
        await baixarEstoqueOsUseCase(tx, { osId: id, codigoOs: contexto.os.codigo, usuarioId });
    });
    return detalhe;
}
