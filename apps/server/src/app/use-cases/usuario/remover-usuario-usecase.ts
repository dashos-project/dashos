import { prisma } from "../../../lib/prisma/prisma.js";
import { UsuarioEmUsoError, UsuarioNaoEncontradoError, UsuarioRemoverSiMesmoError } from "../../errors/usuario-errors.js";

interface IRemoverUsuarioRequest {
    id: string;
    usuarioLogadoId: string;
}

// remove o usuário apenas se ele não tiver histórico (OS, vendas, estoque, despesas, logs);
// caso contrário, deve ser desativado para preservar a autoria dos registros.
// Os tokens (recuperação de senha etc.) são apagados em cascata.
export async function removerUsuarioUseCase({ id, usuarioLogadoId }: IRemoverUsuarioRequest): Promise<void> {
    if (id === usuarioLogadoId) throw new UsuarioRemoverSiMesmoError();

    const existente = await prisma.usuario.findUnique({ where: { id } });
    if (!existente) throw new UsuarioNaoEncontradoError();

    const contagens = await Promise.all([
        prisma.ordemServico.count({ where: { OR: [{ usuarioId: id }, { tecnicoId: id }] } }),
        prisma.historicoStatusOs.count({ where: { usuarioId: id } }),
        prisma.venda.count({ where: { usuarioId: id } }),
        prisma.movimentacaoEstoque.count({ where: { usuarioId: id } }),
        prisma.despesa.count({ where: { usuarioId: id } }),
        prisma.log.count({ where: { usuarioId: id } }),
    ]);
    if (contagens.some((total) => total > 0)) throw new UsuarioEmUsoError();

    await prisma.usuario.delete({ where: { id } });
}
