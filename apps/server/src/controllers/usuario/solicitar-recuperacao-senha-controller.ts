import { z } from "zod";
import type { Request, Response } from "express";
import { solicitarRecuperacaoSenhaUseCase } from "../../app/use-cases/usuario/solicitar-recuperacao-senha-usecase.js";

const schemaSolicitarRecuperacaoBody = z.object({
    email: z.string().email("Invalid email address."),
});

// responde sempre 204, exista ou não o e-mail
export async function solicitarRecuperacaoSenhaController(request: Request, response: Response) {
    const { email } = schemaSolicitarRecuperacaoBody.parse(request.body);
    await solicitarRecuperacaoSenhaUseCase({ email, ip: request.ip, userAgent: request.get("user-agent") });
    return response.status(204).send();
}
