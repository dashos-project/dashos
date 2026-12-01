import { prisma } from "../../../lib/prisma/prisma.js";
import { removeUndefined } from "../../../lib/utils/remove-undefined.js";
import {
    PerfilNaoEncontradoError,
    UsuarioAlterarProprioAcessoError,
    UsuarioNaoEncontradoError,
} from "../../errors/usuario-errors.js";
import { selecionarDadosUsuario } from "./shared/dados-usuario.js";

interface IAtualizarUsuarioRequest {
    id: string;
    usuarioLogadoId: string;
    perfilId?: number | undefined;
    nomeCompleto?: string | undefined;
    telefone?: string | null | undefined;
    ativo?: boolean | undefined;
}

export async function atualizarUsuarioUseCase({
    id, usuarioLogadoId, ...campos
}: IAtualizarUsuarioRequest) {
    const existente = await prisma.usuario.findUnique({ where: { id } });
    if (!existente) throw new UsuarioNaoEncontradoError();

    // impede que o admin se tranque fora do sistema
    const alteraProprioAcesso = id === usuarioLogadoId && (
        campos.ativo === false
        || (campos.perfilId !== undefined && campos.perfilId !== existente.perfilId)
    );
    if (alteraProprioAcesso) throw new UsuarioAlterarProprioAcessoError();

    if (campos.perfilId !== undefined && campos.perfilId !== existente.perfilId) {
        const perfil = await prisma.perfil.findUnique({ where: { id: campos.perfilId } });
        if (!perfil) throw new PerfilNaoEncontradoError();
    }

    const usuario = await prisma.usuario.update({
        where: { id },
        data: { ...removeUndefined(campos), dtAtualizacao: new Date() },
        select: selecionarDadosUsuario,
    });

    return { usuario };
}
