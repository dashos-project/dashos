import { z } from "zod";
import type { Request, Response } from "express";
import { usuarioUseCase } from "../../app/use-cases/usuario/usuario-usecase.js";
import { loginNaoAutorizadoError } from "../../app/errors/usuario-errors.js";

const schemaUsuarioRequestBody = z.object({
    userId: z.string().nonempty(),
});

export async function usuarioController(request: Request, response: Response) {
    try {
        const { userId } = schemaUsuarioRequestBody.parse(request);

        const data = await usuarioUseCase({ userId });
        return response.status(200).send(data);

    } catch (error) {

        //Mudar mensagem de erro para caso o usuário não seja encontrado
        if (error instanceof loginNaoAutorizadoError) {
            return response.status(404).send(error.message);
        }
        throw error;
    }
}