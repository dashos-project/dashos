import { receberPagamentosDaOs } from "../venda/shared/venda-da-os.js";
import type { IDadosPagamento } from "../venda/shared/registrar-pagamento.js";
import { executarEmOs } from "./shared/executar-em-os.js";

interface IRegistrarPagamentoRequest extends IDadosPagamento {
    id: string;
    usuarioId: string;
}

// recebimento pela tela da OS (sinal, pagamentos parciais e quitação). Os pagamentos ficam na venda da OS;
// registrar um pagamento não muda o status da OS.
export async function registrarPagamentoUseCase({ id, usuarioId, ...dados }: IRegistrarPagamentoRequest) {
    const { detalhe } = await executarEmOs(id, (tx, contexto) => receberPagamentosDaOs(tx, { contexto, usuarioId, ...dados }));
    return detalhe;
}
