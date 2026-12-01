export class DespesaError extends Error {
    constructor(message: string, public readonly status: number = 422) {
        super(message);
    }
}

export class UsuarioNaoAutenticadoError extends DespesaError {
    constructor() {
        super("Não Autorizado.", 401);
    }
}

export class DespesaNaoEncontradaError extends DespesaError {
    constructor() {
        super("Despesa não encontrada.", 404);
    }
}

export class FormaPagamentoInvalidaError extends DespesaError {
    constructor() {
        super("Forma de pagamento inválida ou inativa.", 422);
    }
}
