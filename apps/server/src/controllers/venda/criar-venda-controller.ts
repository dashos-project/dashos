import { z } from "zod";
import type { Request, Response } from "express";
import { criarVendaUseCase } from "../../app/use-cases/venda/criar-venda-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { ClienteNaoEncontradoError } from "../../app/errors/cliente-errors.js";
import { ProdutoInativoError, ProdutoNaoEncontradoError } from "../../app/errors/produto-errors.js";
import { schemaDinheiro, schemaProdutoEntrada, usuarioDaRequisicao } from "./shared/schemas.js";

const schemaCriarVendaBody = z.object({
    clienteId: z.uuid().nullish(),
    observacoes: z.string().trim().max(5000).nullish(),
    descontoTotal: schemaDinheiro.optional(),
    produtos: z.array(schemaProdutoEntrada).max(100).default([]),
});

export async function criarVendaController(request: Request, response: Response) {
    try {
        const dados = schemaCriarVendaBody.parse(request.body);
        const data = await criarVendaUseCase({ usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof VendaError || error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof ClienteNaoEncontradoError || error instanceof ProdutoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ProdutoInativoError) {
            return response.status(422).send({ message: error.message });
        }
        throw error;
    }
}
