import { z } from "zod";
import type { Request, Response } from "express";
import { redefinirSenhaUseCase } from "../../app/use-cases/usuario/redefinir-senha-usecase.js";
import { UsuarioError } from "../../app/errors/usuario-errors.js";
import { schemaNovaSenha } from "./shared/schemas.js";

const schemaRedefinirSenhaBody = z.object({
    email: z.string().email("Invalid email address."),
    codigo: z.string().regex(/^\d{6}$/, "O código deve ter 6 dígitos."),
    novaSenha: schemaNovaSenha,
});

export async function redefinirSenhaController(request: Request, response: Response) {
    try {
        const { email, codigo, novaSenha } = schemaRedefinirSenhaBody.parse(request.body);
        await redefinirSenhaUseCase({ email, codigo, novaSenha });
        return response.status(204).send();
    } catch (error) {
        if (error instanceof UsuarioError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
