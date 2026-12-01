export class TipoServicoJaExisteError extends Error {
    constructor() {
        super("Já existe um tipo de serviço com este nome.");
    }
}

export class TipoServicoNaoEncontradoError extends Error {
    constructor() {
        super("Tipo de serviço não encontrado.");
    }
}

export class TipoServicoEmUsoError extends Error {
    constructor() {
        super("Este tipo de serviço já foi usado em ordens de serviço. Desative-o em vez de excluir.");
    }
}