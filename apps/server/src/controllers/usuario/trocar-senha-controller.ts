import { z } from "zod";
import type { Request, Response } from "express";
import { trocarSenhaUseCase } from "../../app/use-cases/usuario/trocar-senha-usecase.js";
import { UsuarioError } from "../../app/errors/usuario-errors.js";
import { schemaNovaSenha, usuarioDaRequisicao } from "./shared/schemas.js";

const schemaTrocarSenhaBody = z.object({
    senhaAtual: z.string().min(1, "Informe a senha atual."),
    novaSenha: schemaNovaSenha,
});

export async function trocarSenhaController(request: Request, response: Response) {
    try {
        const { senhaAtual, novaSenha } = schemaTrocarSenhaBody.parse(request.body);
        await trocarSenhaUseCase({ userId: usuarioDaRequisicao(request), senhaAtual, novaSenha });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof UsuarioError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
