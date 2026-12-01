export class ClienteJaExisteError extends Error {
    constructor() {
        super("Já existe um cliente com este CPF/CNPJ.");
    }
}

export class ClienteNaoEncontradoError extends Error {
    constructor() {
        super("Cliente não encontrado.");
    }
}

export class ClienteEmUsoError extends Error {
    constructor() {
        super("Este cliente possui equipamentos, ordens de serviço, vendas ou notificações vinculados. Desative-o em vez de excluir.");
    }
}

export class ClienteDocumentoIncompativelError extends Error {
    constructor() {
        super("O CPF/CNPJ informado não corresponde ao tipo de cliente (F = CPF, J = CNPJ).");
    }
}