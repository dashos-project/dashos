import { montarDetalheVenda } from "./shared/montar-detalhe-venda.js";

export async function buscarVendaUseCase({ id }: { id: string }) {
    return montarDetalheVenda(id);
}
