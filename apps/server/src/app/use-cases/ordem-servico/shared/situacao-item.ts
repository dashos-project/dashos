// Situação de um serviço/peça da OS em relação ao escopo aprovado pelo cliente.
// - vigente: faz parte do escopo atual (aprovado, ou ainda em definição antes da primeira aprovação);
// - inclusao_pendente: incluído após a aprovação, aguardando a decisão do cliente (entra no valor proposto);
// - remocao_pendente: retirado após a aprovação, aguardando a decisão do cliente (sai do valor proposto,
//   mas continua no escopo aprovado até a decisão).
export const SITUACAO_ITEM = {
    vigente: "vigente",
    inclusaoPendente: "inclusao_pendente",
    remocaoPendente: "remocao_pendente",
} as const;

export type SituacaoItem = (typeof SITUACAO_ITEM)[keyof typeof SITUACAO_ITEM];

// itens que compõem o valor proposto da OS (ods_valor_total)
export const SITUACOES_NO_VALOR_PROPOSTO: SituacaoItem[] = [SITUACAO_ITEM.vigente, SITUACAO_ITEM.inclusaoPendente];

export const SITUACOES_PENDENTES: SituacaoItem[] = [SITUACAO_ITEM.inclusaoPendente, SITUACAO_ITEM.remocaoPendente];
