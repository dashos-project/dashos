import { compare, hash } from "bcrypt";
import { prisma } from "../../../lib/prisma/prisma.js";
import { env } from "../../../lib/env/env.js";
import { NovaSenhaIgualAtualError, SenhaAtualIncorretaError, UsuarioNaoEncontradoError } from "../../errors/usuario-errors.js";

interface ITrocarSenhaRequest {
    userId: string;
    senhaAtual: string;
    novaSenha: string;
}

// troca a senha do usuário logado (inclusive a temporária do primeiro acesso). Incrementar a versão
// do token encerra todas as sessões abertas: o usuário precisa entrar de novo com a senha nova.
export async function trocarSenhaUseCase({ userId, senhaAtual, novaSenha }: ITrocarSenhaRequest) {
    const usuario = await prisma.usuario.findUnique({ where: { id: userId } });
    if (!usuario) throw new UsuarioNaoEncontradoError();

    if (!(await compare(senhaAtual, usuario.senha))) throw new SenhaAtualIncorretaError();
    if (senhaAtual === novaSenha) throw new NovaSenhaIgualAtualError();

    await prisma.usuario.update({
        where: { id: userId },
        data: {
            senha: await hash(novaSenha, env.SALT_ROUNDS),
            trocarSenha: false,
            tokenVersao: { increment: 1 },
            dtAtualizacao: new Date(),
        },
    });
}