import type { Request, Response, NextFunction } from "express";
import jwt, {type JwtPayload} from "jsonwebtoken";
import { env } from "../../lib/env/env.js";

interface TokenPayload extends JwtPayload {
    perfilNome: string;
}


export function verificarAutorizacao(permissoes: string[]) {
    return function (request: Request, response: Response, next: NextFunction) {
        try {
            const authHeader = request.headers.authorization;
        
            if (!authHeader) {
                return response.status(401).json({ message: "Não Autorizado." });
            }

            const [_, token] = authHeader.split(' ');
            const { perfilNome } = jwt.verify(String(token), env.JWT_SECRET) as TokenPayload; 
        
            request.perfilNome = perfilNome;

            if (!perfilNome || !permissoes.includes(perfilNome)) {
                //alterar mensagem de erro para throw new error
                return response.status(401).json({ message: "Permissão negada." });
            }
            
            return next();
        } catch (error) {
            //alterar mensagem de erro para throw new error
            return response.status(401).json({ message: "Permissão negada." });
        }
    }
}