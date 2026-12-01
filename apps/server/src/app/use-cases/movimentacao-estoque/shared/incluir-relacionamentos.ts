// relacionamentos devolvidos em toda consulta de movimentação
export const incluirRelacionamentos = {
    tipoMovimentacao: true,
    peca: { select: { id: true, cod: true, nome: true, estoqueAtual: true } },
    produto: { select: { id: true, cod: true, nome: true, estoqueAtual: true } },
    fornecedor: { select: { id: true, nomeFantasia: true } },
    usuario: { select: { id: true, nomeCompleto: true } },
    os: { select: { id: true, numero: true, codigo: true } },
    venda: { select: { id: true, numero: true } },
} as const;
