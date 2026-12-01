import { VendaError } from "./venda-errors.js";

// Erros do módulo de Produtos da Venda (tb_produto_venda).
// Herdam de VendaError: os produtos são sempre operados dentro de uma venda, então os controllers
// de venda já devolvem o HTTP status correto.
export class ProdutoVendaError extends VendaError {}

// --- 404 ---
export class ProdutoNaVendaNaoEncontradoError extends ProdutoVendaError {
    constructor() {
        super("Produto não encontrado nesta venda.", 404);
    }
}

// --- 409 ---
export class ProdutoJaNaVendaError extends ProdutoVendaError {
    constructor() {
        super("Este produto já está na venda. Remova-o e adicione novamente com a nova quantidade.", 409);
    }
}

// --- 422 ---
export class ValorProdutoNaoInformadoError extends ProdutoVendaError {
    constructor(nome: string) {
        super(`Informe o valor unitário do produto "${nome}" (não há preço de venda cadastrado).`);
    }
}

export class QuantidadeProdutoInvalidaError extends ProdutoVendaError {
    constructor() {
        super("A quantidade do produto deve ser um número inteiro positivo.");
    }
}
