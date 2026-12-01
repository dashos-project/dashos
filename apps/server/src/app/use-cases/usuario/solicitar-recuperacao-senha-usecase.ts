import { hash } from "bcrypt";
import { prisma } from "../../../lib/prisma/prisma.js";
import { env } from "../../../lib/env/env.js";
import { enviarCodigoRecuperacao } from "../../../lib/email/enviar-codigo-recuperacao.js";
import { gerarCodigoOtp } from "./shared/gerar-segredos.js";
import { TIPO_TOKEN_RESET_SENHA, VALIDADE_CODIGO_MINUTOS } from "./shared/recuperacao-senha.js";

interface ISolicitarRecuperacaoSenhaRequest {
    email: string;
    ip?: string | undefined;
    userAgent?: string | undefined;
}

// gera um código OTP de 6 dígitos e envia por e-mail. Só o hash fica gravado em tb_usuario_token;
// códigos anteriores ainda válidos são revogados. Não informa se o e-mail existe (evita enumeração).
export async function solicitarRecuperacaoSenhaUseCase({ email, ip, userAgent }: ISolicitarRecuperacaoSenhaRequest) {
    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario || !usuario.ativo) return;

    const codigo = gerarCodigoOtp();
    const agora = new Date();

    await prisma.$transaction([
        prisma.usuarioToken.updateMany({
            where: { usuarioId: usuario.id, tipo: TIPO_TOKEN_RESET_SENHA, usadoEm: null, revogadoEm: null },
            data: { revogadoEm: agora },
        }),
        prisma.usuarioToken.create({
            data: {
                usuarioId: usuario.id,
                tipo: TIPO_TOKEN_RESET_SENHA,
                hash: await hash(codigo, env.SALT_ROUNDS),
                ip: ip?.slice(0, 45) ?? null,
                userAgent: userAgent?.slice(0, 255) ?? null,
                expiraEm: new Date(agora.getTime() + VALIDADE_CODIGO_MINUTOS * 60 * 1000),
            },
        }),
    ]);

    // falha no envio não é propagada: a resposta continua igual à de e-mail inexistente
    try {
        await enviarCodigoRecuperacao(usuario.email, codigo, VALIDADE_CODIGO_MINUTOS);
    } catch (error) {
        console.error("Falha ao enviar código de recuperação de senha:", error);
    }
}
