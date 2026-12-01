// Fornecedor é compartilhado com o módulo de fornecedores (mesma classe para o instanceof funcionar).
export { FornecedorNaoEncontradoError } from "./fornecedor-errors.js";

export class PecaJaExisteError extends Error {
    constructor() {
        super("Já existe uma peça com este código.");
    }
}

export class PecaNaoEncontradaError extends Error {
    constructor() {
        super("Peça não encontrada.");
    }
}

export class PecaEmUsoError extends Error {
    constructor() {
        super("Esta peça já foi usada em ordens de serviço ou possui movimentações de estoque. Desative-a em vez de excluir.");
    }
}

export class PecaInativaError extends Error {
    constructor() {
        super("Esta peça está inativa e não pode ser usada em ordens de serviço.");
    }
}
