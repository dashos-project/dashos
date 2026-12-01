import { montarDetalheOs } from "./shared/montar-detalhe-os.js";

export async function buscarOsUseCase({ id }: { id: string }) {
    return montarDetalheOs(id);
}
