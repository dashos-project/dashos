// campos públicos do usuário (nunca expõe senha nem versão do token)
export const selecionarDadosUsuario = {
    id: true,
    perfilId: true,
    nomeCompleto: true,
    email: true,
    telefone: true,
    ativo: true,
    trocarSenha: true,
    dtCriacao: true,
    dtAtualizacao: true,
    perfil: { select: { nome: true } },
} as const;
