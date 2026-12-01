import { prisma } from "../../../lib/prisma/prisma.js";
import { UsuarioNaoEncontradoError } from "../../errors/usuario-errors.js";
import { selecionarDadosUsuario } from "./shared/dados-usuario.js";

export async function buscarUsuarioUseCase({ id }: { id: string }) {
    const usuario = await prisma.usuario.findUnique({ where: { id }, select: selecionarDadosUsuario });
    if (!usuario) throw new UsuarioNaoEncontradoError();

    return { usuario };
}
