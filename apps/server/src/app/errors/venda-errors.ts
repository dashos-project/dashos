// Erros do módulo de Vendas.
// Todos herdam de VendaError, que carrega o HTTP status que o controller deve devolver.
// Os erros de pagamento também são usados pela OS, que registra seus recebimentos na venda tipo "O".
export class VendaError extends Error {
    constructor(message: string, public readonly status: number = 422) {
        super(message);
    }
}

// --- 401 ---
export class UsuarioNaoAutenticadoError extends VendaError {
    constructor() {
        super("Não Autorizado.", 401);
    }
}

// --- 404 ---
export class VendaNaoEncontradaError extends VendaError {
    constructor() {
        super("Venda não encontrada.", 404);
    }
}

// --- 409 (estado/conflito) ---
export class VendaEncerradaError extends VendaError {
    constructor(status: string) {
        super(`Esta venda está ${status} e não aceita novas operações.`, 409);
    }
}

export class VendaDaOsError extends VendaError {
    constructor() {
        super("Esta venda pertence a uma ordem de serviço; para cancelá-la, cancele a OS.", 409);
    }
}

export class VendaComPagamentoError extends VendaError {
    constructor() {
        super("Esta venda já possui pagamentos registrados; produtos e desconto não podem mais ser alterados.", 409);
    }
}

export class CancelamentoVendaNaoPermitidoError extends VendaError {
    constructor(motivo: string) {
        super(`Cancelamento não permitido: ${motivo}`, 409);
    }
}

export class PagamentoExcedeSaldoError extends VendaError {
    constructor(saldo: string) {
        super(`O valor informado excede o saldo a pagar (R$ ${saldo}).`, 409);
    }
}

// --- 422 (dados/configuração) ---
export class ClienteInativoError extends VendaError {
    constructor() {
        super("O cliente está inativo.");
    }
}

export class VendaSemItensError extends VendaError {
    constructor() {
        super("A venda precisa ter itens (produtos ou OS) e valor total maior que zero para receber pagamento.");
    }
}

export class DescontoInvalidoError extends VendaError {
    constructor(subtotal: string) {
        super(`O desconto incide somente sobre os produtos e deve ser menor que o subtotal dos produtos (R$ ${subtotal}).`);
    }
}

export class AssistenciaNaoConfiguradaError extends VendaError {
    constructor() {
        super("Os dados da assistência (tb_assistencia) não estão cadastrados; não é possível numerar a venda.");
    }
}

export class FormaPagamentoInvalidaError extends VendaError {
    constructor() {
        super("Forma de pagamento inválida ou inativa.");
    }
}

export class StatusPagamentoNaoConfiguradoError extends VendaError {
    constructor() {
        super("Não foi possível identificar o status de pagamento \"pago\" em tb_status_pagamento. Informe statusPagamentoId.");
    }
}

export class StatusPagamentoInvalidoError extends VendaError {
    constructor() {
        super("Status de pagamento inválido.");
    }
}

export class ValorPagamentoInvalidoError extends VendaError {
    constructor(motivo: string) {
        super(`Valor de pagamento inválido: ${motivo}`);
    }
}

// --- 403 ---
export class PagamentoNaoAutorizadoError extends VendaError {
    constructor() {
        super("Seu perfil não tem permissão para registrar pagamentos.", 403);
    }
}

// --- pagamentos: regras por forma e por linha ---
export class ParcelamentoNaoPermitidoError extends VendaError {
    constructor(forma: string) {
        super(`A forma de pagamento "${forma}" não permite parcelamento.`);
    }
}

export class ParcelasExcedidasError extends VendaError {
    constructor(forma: string, maximo: number) {
        super(`A forma de pagamento "${forma}" permite no máximo ${maximo} parcelas.`);
    }
}

export class TrocoNaoPermitidoError extends VendaError {
    constructor(forma: string) {
        super(`A forma de pagamento "${forma}" não aceita valor recebido diferente do valor pago (troco).`);
    }
}

export class ValorRecebidoInsuficienteError extends VendaError {
    constructor() {
        super("O valor recebido do cliente não pode ser menor que o valor do pagamento.");
    }
}

export class TotalAbaixoDoRecebidoError extends VendaError {
    constructor(recebido: string) {
        super(`O total da venda não pode ficar abaixo do valor já recebido (R$ ${recebido}).`, 409);
    }
}
