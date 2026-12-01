import { z } from "zod";
import { schemaRegistrarPagamentoBody } from "../../venda/shared/schemas.js";

// --- schemas compartilhados entre os controllers de OS ---
export const schemaIdParams = z.object({
    id: z.uuid(),
});

// valor monetário em reais com no máximo 2 casas decimais
export const schemaDinheiro = z
    .number()
    .nonnegative()
    .max(9_999_999_999.99)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, { message: "Use no máximo 2 casas decimais." });

export const schemaServicoEntrada = z.object({
    tipoServicoId: z.number().int().positive(),
    descricao: z.string().trim().max(1000).nullish(),
    valorUni: schemaDinheiro.optional(),
    quantidade: z.number().int().positive().max(1000).default(1),
});

// código de exibição da OS: livre (a sugestão OS-000001 é só uma recomendação); a OS continua identificada pelo id
export const schemaCodigoOs = z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Informe o código da OS.")
    .max(30, "Use no máximo 30 caracteres.")
    .regex(/^[A-Z0-9][A-Z0-9._/-]*$/, "Use letras, números, hífen, ponto, barra ou sublinhado, sem espaços.");

// usado na revisão e na criação: o que é revisado é exatamente o que será criado
export const schemaCriarOsBody = z.object({
    // omitido: a API atribui o próximo código da sequência
    codigo: schemaCodigoOs.optional(),
    clienteId: z.uuid(),
    equipamentoId: z.uuid(),
    tipoOsId: z.number().int().positive(),
    acessorios: z.string().trim().max(500).nullish(),
    problema: z.string().trim().min(3, "Descreva o problema relatado (mín. 3 caracteres).").max(5000),
    observacoes: z.string().trim().max(5000).nullish(),
    prazoAcordado: z.coerce.date().nullish(),
    tecnicoId: z.uuid().nullish(),
    servicos: z.array(schemaServicoEntrada).max(50).default([]),
    // sinal opcional, registrado na venda da OS na mesma transação da criação (só OS sem orçamento)
    entrada: schemaRegistrarPagamentoBody.optional(),
});
