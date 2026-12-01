import { prisma } from "../../../lib/prisma/prisma.js";
import { ehTipoAutomatico, ehTipoEstoqueInicial, sentidoDoTipo } from "./shared/tipo-movimentacao.js";

// tb_tipo_movimentacao não tem CRUD na API (é populada via SQL); aqui só é listada para o front
// montar o lançamento. "manual" indica se o tipo pode ser usado em POST /movimentacoes-estoque
// ("Estoque inicial" é exclusivo do cadastro do item).
export async function listarTiposMovimentacaoUseCase({ apenasManuais }: { apenasManuais: boolean }) {
    const tipos = await prisma.tipoMovimentacao.findMany({ orderBy: [{ tipo: "asc" }, { nome: "asc" }] });

    const itens = tipos
        .map((t) => ({ id: t.id, nome: t.nome, sentido: sentidoDoTipo(t), desc: t.desc, manual: !ehTipoAutomatico(t.nome) && !ehTipoEstoqueInicial(t.nome) }))
        .filter((t) => !apenasManuais || t.manual);

    return { itens };
}
