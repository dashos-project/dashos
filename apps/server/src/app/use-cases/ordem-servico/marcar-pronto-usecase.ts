import { AcaoNaoPermitidaNoStatusError, ManutencaoNaoIniciadaError } from "../../errors/ordem-servico-errors.js";
import { obterVendaDaOs } from "../venda/shared/venda-da-os.js";
import { valorDevido } from "./shared/calcular-totais.js";
import { executarEmOs } from "./shared/executar-em-os.js";
import { manutencaoIniciadaNaOs } from "./shared/manutencao.js";
import { mudarStatus } from "./shared/mudar-status.js";
import { validarPrazoFuturo } from "./shared/validacoes.js";

interface IMarcarProntoRequest {
    id: string;
    usuarioId: string;
    prazoRetirada?: Date | null | undefined;
}

// Em execução → Pagamento (equipamento pronto; sem valor a cobrar, segue para Ag. Entrega). Isso NÃO significa que a OS foi paga: garante a venda
// da OS (valor devido), onde o cliente paga e pode levar produtos junto. Mesmo quitada antes, a OS para em Pagamento para a conferência.
export async function marcarProntoUseCase({ id, usuarioId, prazoRetirada }: IMarcarProntoRequest) {
    const { detalhe } = await executarEmOs(id, async (tx, contexto) => {
        if (contexto.etapa !== "execucao") {
            throw new AcaoNaoPermitidaNoStatusError("marcar como pronto", contexto.os.statusOs.nome);
        }
        validarPrazoFuturo(prazoRetirada);

        if (!(await manutencaoIniciadaNaOs(tx, id))) throw new ManutencaoNaoIniciadaError();

        const statusPagamento = await mudarStatus(tx, {
            contexto,
            para: "pagamento",
            usuarioId,
            observacao: "Manutenção concluída; OS pronta para pagamento e entrega.",
            dados: { dataConclusao: new Date(), ...(prazoRetirada ? { prazoRetirada } : {}) },
        });
        const venda = await obterVendaDaOs(tx, {
            osId: id,
            codigoOs: contexto.os.codigo,
            clienteId: contexto.os.clienteId,
            usuarioId,
            valorDevido: valorDevido(contexto.os, contexto.exigeOrcamento),
        });

        // sem valor a cobrar não há pagamento possível (a venda recusa total zero): segue direto para a entrega
        if (venda.valorTotal.lte(0)) {
            await mudarStatus(tx, {
                contexto: { ...contexto, os: { ...contexto.os, statusOs: statusPagamento, statusOsId: statusPagamento.id }, etapa: "pagamento" },
                para: "entrega",
                usuarioId,
                observacao: "OS sem valor a cobrar; equipamento aguardando entrega ao cliente.",
            });
        }
    });
    return detalhe;
}
