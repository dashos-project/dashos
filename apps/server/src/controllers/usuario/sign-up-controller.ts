import { z } from "zod";
import type { Request, Response } from "express";
import { signUpUseCase } from "../../app/use-cases/usuario/sign-up-usecase.js";
import { usuarioJaExisteError } from "../../app/errors/usuario-errors.js";

// a senha não é informada: o sistema gera uma temporária, enviada por e-mail ao usuário e devolvida na resposta
const schemaSignUpRequestBody = z.object({
    perfilId: z.number(),
    nomeCompleto: z.string().min(3, "Full name must be at least 3 characters long."),
    email: z.string().email("Invalid email address."),
    telefone: z.string().max(20, "Phone number must be at most 20 characters long.").optional(),
    ativo: z.boolean().optional(),
});

export async function signUpController(request: Request, response: Response) {
    try {
        const { perfilId, nomeCompleto, email, telefone, ativo } = schemaSignUpRequestBody.parse(request.body);

        const data = await signUpUseCase({ perfilId, nomeCompleto, email, telefone, ativo });

        return response.status(201).send(data);

    } catch (error) {

        if (error instanceof usuarioJaExisteError) {
            return response.status(409).send(error.message);
        }
        throw error;
    }
}
