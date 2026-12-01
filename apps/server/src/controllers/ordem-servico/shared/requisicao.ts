import type { Request } from "express";
import { UsuarioNaoAutenticadoError } from "../../../app/errors/ordem-servico-errors.js";

// id do usuário logado (preenchido pelo middleware verificarAutenticacao)
export function usuarioDaRequisicao(request: Request): string {
    if (!request.userId) throw new UsuarioNaoAutenticadoError();
    return request.userId;
}

// o corpo é opcional nas ações sem dados: Express 5 deixa request.body indefinido
export function corpoOpcional(request: Request) {
    return request.body ?? {};
}
