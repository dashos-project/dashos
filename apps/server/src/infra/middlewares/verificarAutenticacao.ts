import type { Request, Response, NextFunction } from "express";
import jwt, {type JwtPayload} from "jsonwebtoken";
import { env } from "../../lib/env/env.js";
import { prisma } from "../../lib/prisma/prisma.js";
import type { EscopoToken } from "../../app/use-cases/usuario/shared/token-acesso.js";

interface TokenPayload extends JwtPayload {
    sub: string;
    perfilNome: string;
    versao: number;
    escopo: EscopoToken;
}

// valida o JWT e confere no banco se o usuário segue ativo e se a versão do token ainda é a atual
// (logout e troca de senha incrementam a versão, revogando os tokens emitidos antes).
// `permitirTrocaSenha`: aceita o token restrito do primeiro acesso (só para trocar a senha / sair).
function autenticar(permitirTrocaSenha: boolean) {
    return async function (request: Request, response: Response, next: NextFunction) {
        const authHeader = request.headers.authorization;

        if (!authHeader) {
            //alterar mensagem de erro para throw new error
            return response.status(401).json({ message: "Não Autorizado." });
        }

        let payload: TokenPayload;
        try {
            const [_, token] = authHeader.split(' ');
            payload = jwt.verify(String(token), env.JWT_SECRET) as TokenPayload;
        } catch (error) {
            //alterar mensagem de erro para throw new error
            return response.status(401).json({ message: "Não Autorizado." });
        }

        const usuario = await prisma.usuario.findUnique({
            where: { id: payload.sub },
            select: { ativo: true, tokenVersao: true },
        });

        if (!usuario || !usuario.ativo || usuario.tokenVersao !== payload.versao) {
            return response.status(401).json({ message: "Não Autorizado." });
        }

        if (payload.escopo !== "completo" && !permitirTrocaSenha) {
            return response.status(403).json({ message: "Altere sua senha para continuar." });
        }

        request.userId = payload.sub;
        request.perfilNome = payload.perfilNome;

        return next();
    }
}

export const verificarAutenticacao = autenticar(false);
export const verificarAutenticacaoTrocaSenha = autenticar(true);
