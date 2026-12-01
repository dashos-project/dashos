export class FornecedorJaExisteError extends Error {
    constructor() {
        super("Já existe um fornecedor com este CNPJ.");
    }
}

export class FornecedorNaoEncontradoError extends Error {
    constructor() {
        super("Fornecedor não encontrado.");
    }
}

export class FornecedorEmUsoError extends Error {
    constructor() {
        super("Este fornecedor possui peças, produtos ou movimentações de estoque vinculados. Desative-o em vez de excluir.");
    }
}
