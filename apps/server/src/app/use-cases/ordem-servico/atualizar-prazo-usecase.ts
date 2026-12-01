import { executarEmOs } from "./shared/executar-em-os.js";
import { atualizarPrazoOs } from "./shared/atualizar-prazo.js";

interface IAtualizarPrazoRequest {
    id: string;
    usuarioId: string;
    prazoAcordado: Date | null;
}

// atualização do prazo de entrega em qualquer tipo de OS ativa (ex.: edição da OS sem orçamento)
export async function atualizarPrazoUseCase({ id, usuarioId, prazoAcordado }: IAtualizarPrazoRequest) {
    const { detalhe } = await executarEmOs(id, (tx, contexto) => atualizarPrazoOs(tx, contexto, prazoAcordado, usuarioId));
    return detalhe;
}
