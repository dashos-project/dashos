// Erros do módulo de Movimentação de Estoque.
// Todos herdam de MovimentacaoEstoqueError, que carrega o HTTP status que o controller deve devolver.
export class MovimentacaoEstoqueError extends Error {
    constructor(message: string, public readonly status: number = 422) {
        super(message);
    }
}

// --- 401 ---
export class UsuarioNaoAutenticadoError extends MovimentacaoEstoqueError {
    constructor() {
        super("Não Autorizado.", 401);
    }
}

// --- 404 ---
export class MovimentacaoNaoEncontradaError extends MovimentacaoEstoqueError {
    constructor() {
        super("Movimentação de estoque não encontrada.", 404);
    }
}

export class TipoMovimentacaoNaoEncontradoError extends MovimentacaoEstoqueError {
    constructor() {
        super("Tipo de movimentação não encontrado.", 404);
    }
}

export class ItemEstoqueNaoEncontradoError extends MovimentacaoEstoqueError {
    constructor(item: "peca" | "produto") {
        super(item === "peca" ? "Peça não encontrada." : "Produto não encontrado.", 404);
    }
}

export class FornecedorNaoEncontradoError extends MovimentacaoEstoqueError {
    constructor() {
        super("Fornecedor não encontrado.", 404);
    }
}

// --- 409 ---
export class EstoqueInsuficienteError extends MovimentacaoEstoqueError {
    constructor(item: string, disponivel: number) {
        super(`Estoque insuficiente para "${item}" (disponível: ${disponivel}).`, 409);
    }
}

// --- 422 ---
export class TipoMovimentacaoAutomaticoError extends MovimentacaoEstoqueError {
    constructor(nome: string) {
        super(`O tipo "${nome}" é registrado automaticamente por ordens de serviço/vendas e não pode ser lançado manualmente.`);
    }
}

export class TipoMovimentacaoNaoConfiguradoError extends MovimentacaoEstoqueError {
    constructor(sentido: "E" | "S") {
        super(`Não há tipo de movimentação de estoque de ${sentido === "S" ? "saída" : "entrada"} cadastrado (tb_tipo_movimentacao).`);
    }
}

export class ItemInativoError extends MovimentacaoEstoqueError {
    constructor(item: "peca" | "produto") {
        super(
            item === "peca"
                ? "Esta peça está inativa e não pode receber entradas de estoque."
                : "Este produto está inativo e não pode receber entradas de estoque.",
        );
    }
}

export class AtualizarPrecoCustoSemCustoError extends MovimentacaoEstoqueError {
    constructor() {
        super("Informe o custo unitário para atualizar o preço de custo do item.");
    }
}

export class AtualizarPrecoCustoEmSaidaError extends MovimentacaoEstoqueError {
    constructor() {
        super("O preço de custo só pode ser atualizado em movimentações de entrada.");
    }
}

export class TipoEstoqueInicialManualError extends MovimentacaoEstoqueError {
    constructor() {
        super("O estoque inicial é registrado no cadastro do item e não pode ser lançado manualmente.");
    }
}

export class TipoEstoqueInicialNaoConfiguradoError extends MovimentacaoEstoqueError {
    constructor() {
        super("Não há tipo de movimentação \"Estoque inicial\" cadastrado (tb_tipo_movimentacao).");
    }
}

export class DataAnteriorAoCadastroError extends MovimentacaoEstoqueError {
    constructor() {
        super("A data da movimentação não pode ser anterior ao cadastro do item.");
    }
}
