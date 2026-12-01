import { z } from "zod";
import type { Request, Response } from "express";
import { atualizarUsuarioUseCase } from "../../app/use-cases/usuario/atualizar-usuario-usecase.js";
import { UsuarioError } from "../../app/errors/usuario-errors.js";
import { schemaIdParams, usuarioDaRequisicao } from "./shared/schemas.js";

const schemaAtualizarBody = z
    .object({
        perfilId: z.number().int().positive(),
        nomeCompleto: z.string().trim().min(3, "Full name must be at least 3 characters long.").max(150),
        telefone: z.string().trim().max(20, "Phone number must be at most 20 characters long.").nullish(),
        ativo: z.boolean(),
    })
    .partial()
    .strict()
    .refine((body) => Object.keys(body).length > 0, {
        message: "Informe ao menos um campo para atualizar.",
    });

export async function atualizarUsuarioController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const campos = schemaAtualizarBody.parse(request.body);
        const data = await atualizarUsuarioUseCase({ id, usuarioLogadoId: usuarioDaRequisicao(request), ...campos });
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof UsuarioError) {
            return response.status(error.status).send({ message: error.message });
        }
        throw error;
    }
}
