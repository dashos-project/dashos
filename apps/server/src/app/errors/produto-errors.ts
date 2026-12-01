// Fornecedor é compartilhado com o módulo de fornecedores (mesma classe para o instanceof funcionar).
export { FornecedorNaoEncontradoError } from "./fornecedor-errors.js";

export class ProdutoJaExisteError extends Error {
    constructor() {
        super("Já existe um produto com este código.");
    }
}

export class ProdutoNaoEncontradoError extends Error {
    constructor() {
        super("Produto não encontrado.");
    }
}

export class ProdutoEmUsoError extends Error {
    constructor() {
        super("Este produto já foi usado em vendas ou possui movimentações de estoque. Desative-o em vez de excluir.");
    }
}

export class ProdutoInativoError extends Error {
    constructor() {
        super("Este produto está inativo e não pode ser vendido.");
    }
}
