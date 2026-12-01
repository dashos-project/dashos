import { z } from "zod";
import type { Request, Response } from "express";
import { signInUseCase } from "../../app/use-cases/usuario/sign-in-usecase.js";
import { loginNaoAutorizadoError } from "../../app/errors/usuario-errors.js";

interface ISignInRequest {
    email: string;
    senha: string;
}

const schemaSignInRequestBody = z.object({
    email: z.string().email("Invalid email address."),
    senha: z.string().min(6, "Password must be at least 6 characters long."),
});

export async function signInController(request: Request, response: Response) {
    try {
        const { email, senha } = schemaSignInRequestBody.parse(request.body);

        const data = await signInUseCase({ email, senha });

        return response.status(200).send(data);

    } catch (error) {

        if (error instanceof loginNaoAutorizadoError) {
            return response.status(401).send(error.message);
        }
        throw error;
    }
}