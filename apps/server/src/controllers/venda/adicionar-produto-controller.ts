import type { Request, Response } from "express";
import { adicionarProdutoUseCase } from "../../app/use-cases/venda/adicionar-produto-usecase.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { MovimentacaoEstoqueError } from "../../app/errors/movimentacao-estoque-errors.js";
import { ProdutoInativoError, ProdutoNaoEncontradoError } from "../../app/errors/produto-errors.js";
import { schemaIdParams, schemaProdutoEntrada, usuarioDaRequisicao } from "./shared/schemas.js";

export async function adicionarProdutoController(request: Request, response: Response) {
    try {
        const { id } = schemaIdParams.parse(request.params);
        const dados = schemaProdutoEntrada.parse(request.body);
        const data = await adicionarProdutoUseCase({ id, usuarioId: usuarioDaRequisicao(request), ...dados });
        return response.status(201).send(data);
    } catch (error) {
        if (error instanceof VendaError || error instanceof OrdemServicoError || error instanceof MovimentacaoEstoqueError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (error instanceof ProdutoNaoEncontradoError) {
            return response.status(404).send({ message: error.message });
        }
        if (error instanceof ProdutoInativoError) {
            return response.status(422).send({ message: error.message });
        }
        throw error;
    }
}
