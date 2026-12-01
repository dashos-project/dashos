import { OrdemServicoError } from "./ordem-servico-errors.js";

// Erros do módulo de Peças por OS (tb_peca_por_os).
// Herdam de OrdemServicoError: as peças são sempre operadas dentro de uma OS, então os controllers
// de OS já devolvem o HTTP status correto sem listar estes erros um por um.
export class PecaPorOsError extends OrdemServicoError {}

// --- 404 ---
export class PecaNaOsNaoEncontradaError extends PecaPorOsError {
    constructor() {
        super("Peça não encontrada nesta OS.", 404);
    }
}

// --- 409 ---
export class PecaJaNaOsError extends PecaPorOsError {
    constructor() {
        super("Esta peça já está na OS. Remova-a e adicione novamente com a nova quantidade.", 409);
    }
}

// --- 422 ---
export class ValorPecaNaoInformadoError extends PecaPorOsError {
    constructor(nome: string) {
        super(`Informe o valor cobrado da peça "${nome}" (não há preço de venda cadastrado).`);
    }
}

export class QuantidadePecaInvalidaError extends PecaPorOsError {
    constructor() {
        super("A quantidade de peças deve ser um número inteiro positivo (o estoque é controlado em unidades).");
    }
}

export class JustificativaCobrancaPecaError extends PecaPorOsError {
    constructor(nome: string) {
        super(`Informe a justificativa do valor cobrado pela peça "${nome}".`);
    }
}

export class ValorCobradoPecaInvalidoError extends PecaPorOsError {
    constructor(nome: string) {
        super(`Informe um valor maior que zero para cobrar a peça "${nome}", ou inclua-a sem cobrança.`);
    }
}
