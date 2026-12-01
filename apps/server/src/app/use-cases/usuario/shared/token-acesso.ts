import jwt from "jsonwebtoken";
import { env } from "../../../../lib/env/env.js";

// token com escopo "troca_senha" só acessa as rotas de troca de senha e logout
export type EscopoToken = "completo" | "troca_senha";

export interface ITokenAcessoPayload {
    sub: string;
    perfilNome: string;
    versao: number; // precisa ser igual a usu_token_versao; incrementá-la revoga o token
    escopo: EscopoToken;
}

export function gerarTokenAcesso({ sub, perfilNome, versao, escopo }: ITokenAcessoPayload): string {
    return jwt.sign({ sub, perfilNome, versao, escopo }, env.JWT_SECRET, {
        expiresIn: escopo === "troca_senha" ? "15m" : "1d",
    });
}