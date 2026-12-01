// Erros do módulo de Usuário (autenticação, troca e recuperação de senha).
// Todos herdam de UsuarioError, que carrega o HTTP status que o controller deve devolver.
export class UsuarioError extends Error {
    constructor(message: string, public readonly status: number = 422) {
        super(message);
    }
}

// --- 400 ---
export class CodigoRecuperacaoInvalidoError extends UsuarioError {
    constructor() {
        super("Código inválido ou expirado.", 400);
    }
}

// --- 401 ---
export class SenhaAtualIncorretaError extends UsuarioError {
    constructor() {
        super("Senha atual incorreta.", 401);
    }
}

// --- 404 ---
export class UsuarioNaoEncontradoError extends UsuarioError {
    constructor() {
        super("Usuário não encontrado.", 404);
    }
}

export class PerfilNaoEncontradoError extends UsuarioError {
    constructor() {
        super("Perfil não encontrado.", 404);
    }
}

// --- 409 ---
export class UsuarioEmUsoError extends UsuarioError {
    constructor() {
        super("Usuário possui registros vinculados e não pode ser removido. Desative-o.", 409);
    }
}

// --- 422 ---
export class UsuarioRemoverSiMesmoError extends UsuarioError {
    constructor() {
        super("Você não pode remover o próprio usuário.");
    }
}

export class UsuarioAlterarProprioAcessoError extends UsuarioError {
    constructor() {
        super("Você não pode desativar o próprio usuário nem alterar o próprio perfil.");
    }
}

export class NovaSenhaIgualAtualError extends UsuarioError {
    constructor() {
        super("A nova senha deve ser diferente da senha atual.");
    }
}

export class usuarioJaExisteError extends Error {
    constructor() {
        super("Este usuário já existe");
    }
}

export class loginNaoAutorizadoError extends Error {
    constructor() {
        super("E-mail ou senha inválidos. Tente novamente.");
    }
}