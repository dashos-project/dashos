import type { Request, Response } from "express";
import { revisarOsUseCase } from "../../app/use-cases/ordem-servico/revisar-os-usecase.js";
import { CodigoOsEmUsoError, OrdemServicoError } from "../../app/errors/ordem-servico-errors.js";
import { respostaRecursoDuplicado } from "../../app/errors/conflito-de-campo.js";
import { ClienteNaoEncontradoError } from "../../app/errors/cliente-errors.js";
import { EquipamentoNaoEncontradoError } from "../../app/errors/equipamento-erros.js";
import { TipoServicoNaoEncontradoError } from "../../app/errors/tipo-servico-errors.js";
import { schemaCriarOsBody } from "./shared/schemas.js";
import { VendaError } from "../../app/errors/venda-errors.js";
import { garantirPerfilDePagamento } from "../../app/use-cases/venda/shared/registrar-pagamento.js";

// passo "Revisar": valida como a criação definitiva, mas não grava nada
export async function revisarOsController(request: Request, response: Response) {
    try {
        const dados = schemaCriarOsBody.parse(request.body);
        if (dados.entrada) garantirPerfilDePagamento(request.perfilNome);
        const data = await revisarOsUseCase(dados);
        return response.status(200).send(data);
    } catch (error) {
        if (error instanceof CodigoOsEmUsoError) {
            return response.status(409).send(respostaRecursoDuplicado(error));
        }
        if (error instanceof OrdemServicoError || error instanceof VendaError) {
            return response.status(error.status).send({ message: error.message });
        }
        if (
            error instanceof ClienteNaoEncontradoError ||
            error instanceof EquipamentoNaoEncontradoError ||
            error instanceof TipoServicoNaoEncontradoError
        ) {
            return response.status(404).send({ message: error.message });
        }
        throw error;
    }
}
