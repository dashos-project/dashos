import { compare, hash } from "bcrypt";
import { prisma } from "../../../lib/prisma/prisma.js";
import { env } from "../../../lib/env/env.js";
import { CodigoRecuperacaoInvalidoError } from "../../errors/usuario-errors.js";
import { MAX_TENTATIVAS_CODIGO, TIPO_TOKEN_RESET_SENHA } from "./shared/recuperacao-senha.js";

interface IRedefinirSenhaRequest {
    email: string;
    codigo: string;
    novaSenha: string;
}

// valida o código OTP e define a nova senha. Cada erro conta uma tentativa; ao atingir o limite o
// código é revogado. Sucesso consome o código e encerra todas as sessões do usuário.
export async function redefinirSenhaUseCase({ email, codigo, novaSenha }: IRedefinirSenhaRequest) {
    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario || !usuario.ativo) throw new CodigoRecuperacaoInvalidoError();

    const agora = new Date();
    const token = await prisma.usuarioToken.findFirst({
        where: {
            usuarioId: usuario.id,
            tipo: TIPO_TOKEN_RESET_SENHA,
            usadoEm: null,
            revogadoEm: null,
            expiraEm: { gt: agora },
            tentativas: { lt: MAX_TENTATIVAS_CODIGO },
        },
        orderBy: { dtCriacao: "desc" },
    });
    if (!token) throw new CodigoRecuperacaoInvalidoError();

    if (!(await compare(codigo, token.hash))) {
        const { tentativas } = await prisma.usuarioToken.update({
            where: { id: token.id },
            data: { tentativas: { increment: 1 } },
            select: { tentativas: true },
        });
        if (tentativas >= MAX_TENTATIVAS_CODIGO) {
            await prisma.usuarioToken.update({ where: { id: token.id }, data: { revogadoEm: agora } });
        }
        throw new CodigoRecuperacaoInvalidoError();
    }

    const senha = await hash(novaSenha, env.SALT_ROUNDS);

    await prisma.$transaction(async (tx) => {
        // updateMany com o filtro de "não usado" garante uso único mesmo com requisições concorrentes
        const consumido = await tx.usuarioToken.updateMany({
            where: { id: token.id, usadoEm: null, revogadoEm: null },
            data: { usadoEm: agora },
        });
        if (consumido.count === 0) throw new CodigoRecuperacaoInvalidoError();

        await tx.usuario.update({
            where: { id: usuario.id },
            data: { senha, trocarSenha: false, tokenVersao: { increment: 1 }, dtAtualizacao: agora },
        });
    });
}