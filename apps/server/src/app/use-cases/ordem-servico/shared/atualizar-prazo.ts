import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import type { IContextoOs } from "./carregar-contexto.js";
import { registrarHistorico } from "./registrar-historico.js";
import { validarPrazoFuturo } from "./validacoes.js";

function formatarData(data: Date | null) {
    return data ? data.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "sem prazo";
}

// prazo de entrega da OS (ods_prazo_acordado). Na OS com orçamento o prazo da abertura se refere à entrega do
// orçamento; após o diagnóstico um novo prazo é combinado para a entrega do serviço. Retorna false se não mudou.
export async function atualizarPrazoOs(
    tx: Prisma.TransactionClient,
    contexto: IContextoOs,
    prazoAcordado: Date | null,
    usuarioId: string,
): Promise<boolean> {
    const atual = contexto.os.prazoAcordado;
    if ((atual?.getTime() ?? null) === (prazoAcordado?.getTime() ?? null)) return false;
    validarPrazoFuturo(prazoAcordado);

    await tx.ordemServico.update({
        where: { id: contexto.os.id },
        data: { prazoAcordado, dtAtualizacao: new Date() },
    });
    await registrarHistorico(tx, {
        osId: contexto.os.id,
        statusOsId: contexto.os.statusOsId,
        usuarioId,
        evento: "prazo_atualizado",
        observacao: `Prazo de entrega: ${formatarData(atual)} → ${formatarData(prazoAcordado)}.`,
    });
    return true;
}
