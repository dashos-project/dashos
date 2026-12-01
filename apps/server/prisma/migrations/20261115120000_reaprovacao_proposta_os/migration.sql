-- Reaprovação de alterações de serviços/peças na OS: versões da proposta (tb_proposta_os), situação dos itens
-- (inclusão/remoção pendente de aprovação), cobrança opcional de peças, etapa de retorno da OS e reembolsos
-- com registro próprio vinculado à venda e aos recebimentos de origem. Nenhum dado existente é alterado ou removido.


ALTER TABLE "tb_item_servico_os" ADD COLUMN "ios_situacao" VARCHAR(20) NOT NULL DEFAULT 'vigente';

ALTER TABLE "tb_ordem_servico" ADD COLUMN "tb_status_os_sos_id_retorno" INTEGER;

ALTER TABLE "tb_peca_por_os" ADD COLUMN "ppo_cobrado" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "ppo_justificativa" TEXT,
ADD COLUMN     "ppo_situacao" VARCHAR(20) NOT NULL DEFAULT 'vigente';

CREATE TABLE "tb_proposta_os" (
    "pos_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_ordem_servico_ods_id" UUID NOT NULL,
    "pos_versao" INTEGER NOT NULL,
    "pos_situacao" VARCHAR(20) NOT NULL,
    "pos_reaprovacao" BOOLEAN NOT NULL DEFAULT false,
    "pos_valor_servicos" DECIMAL(12,2) NOT NULL,
    "pos_valor_pecas" DECIMAL(12,2) NOT NULL,
    "pos_valor_total" DECIMAL(12,2) NOT NULL,
    "pos_valor_anterior" DECIMAL(12,2),
    "pos_itens" JSONB NOT NULL,
    "pos_motivo" TEXT,
    "pos_canal" VARCHAR(20),
    "pos_dt_envio" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tb_usuario_usu_id_envio" UUID NOT NULL,
    "pos_dt_decisao" TIMESTAMPTZ,
    "tb_usuario_usu_id_decisao" UUID,
    "pos_motivo_recusa" TEXT,
    "pos_decisao_recusa" VARCHAR(20),
    "pos_decisao_observacao" TEXT,
    "pos_dt_decisao_recusa" TIMESTAMPTZ,
    "pos_viavel_sem_adicionais" BOOLEAN,
    "pos_viabilidade_justificativa" TEXT,
    "tb_usuario_usu_id_viabilidade" UUID,
    "pos_dt_viabilidade" TIMESTAMPTZ,

    CONSTRAINT "tb_proposta_os_pkey" PRIMARY KEY ("pos_id")
);

CREATE TABLE "tb_reembolso" (
    "rem_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_venda_ven_id" UUID NOT NULL,
    "tb_ordem_servico_ods_id" UUID,
    "tb_forma_pagamento_fpg_id" INTEGER NOT NULL,
    "tb_usuario_usu_id" UUID NOT NULL,
    "rem_valor" DECIMAL(12,2) NOT NULL,
    "rem_motivo" TEXT NOT NULL,
    "rem_data" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_reembolso_pkey" PRIMARY KEY ("rem_id")
);

CREATE TABLE "tb_reembolso_pagamento" (
    "rpg_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_reembolso_rem_id" UUID NOT NULL,
    "tb_pagamento_pag_id" UUID NOT NULL,
    "rpg_valor" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "tb_reembolso_pagamento_pkey" PRIMARY KEY ("rpg_id")
);

CREATE UNIQUE INDEX "uq_proposta_os_versao" ON "tb_proposta_os"("tb_ordem_servico_ods_id", "pos_versao");

CREATE INDEX "idx_reembolso_venda" ON "tb_reembolso"("tb_venda_ven_id");

CREATE INDEX "idx_reembolso_pagamento" ON "tb_reembolso_pagamento"("tb_pagamento_pag_id");

ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "fk_os_status_retorno" FOREIGN KEY ("tb_status_os_sos_id_retorno") REFERENCES "tb_status_os"("sos_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tb_proposta_os" ADD CONSTRAINT "tb_proposta_os_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tb_proposta_os" ADD CONSTRAINT "tb_proposta_os_tb_usuario_usu_id_envio_fkey" FOREIGN KEY ("tb_usuario_usu_id_envio") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tb_proposta_os" ADD CONSTRAINT "tb_proposta_os_tb_usuario_usu_id_decisao_fkey" FOREIGN KEY ("tb_usuario_usu_id_decisao") REFERENCES "tb_usuario"("usu_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tb_proposta_os" ADD CONSTRAINT "tb_proposta_os_tb_usuario_usu_id_viabilidade_fkey" FOREIGN KEY ("tb_usuario_usu_id_viabilidade") REFERENCES "tb_usuario"("usu_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tb_reembolso" ADD CONSTRAINT "tb_reembolso_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_venda_ven_id") REFERENCES "tb_venda"("ven_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tb_reembolso" ADD CONSTRAINT "tb_reembolso_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tb_reembolso" ADD CONSTRAINT "tb_reembolso_tb_forma_pagamento_fpg_id_fkey" FOREIGN KEY ("tb_forma_pagamento_fpg_id") REFERENCES "tb_forma_pagamento"("fpg_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tb_reembolso" ADD CONSTRAINT "tb_reembolso_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tb_reembolso_pagamento" ADD CONSTRAINT "tb_reembolso_pagamento_tb_reembolso_rem_id_fkey" FOREIGN KEY ("tb_reembolso_rem_id") REFERENCES "tb_reembolso"("rem_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tb_reembolso_pagamento" ADD CONSTRAINT "tb_reembolso_pagamento_tb_pagamento_pag_id_fkey" FOREIGN KEY ("tb_pagamento_pag_id") REFERENCES "tb_pagamento"("pag_id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ------------------------------------------------------------
-- Regras de integridade não representáveis no Prisma
-- ------------------------------------------------------------
ALTER TABLE "tb_item_servico_os"
    ADD CONSTRAINT "ck_ios_situacao" CHECK ("ios_situacao" IN ('vigente', 'inclusao_pendente', 'remocao_pendente'));

ALTER TABLE "tb_peca_por_os"
    ADD CONSTRAINT "ck_ppo_situacao" CHECK ("ppo_situacao" IN ('vigente', 'inclusao_pendente', 'remocao_pendente')),
    ADD CONSTRAINT "ck_ppo_cobranca" CHECK ("ppo_cobrado" OR "ppo_val_uni_cobrado" = 0);

ALTER TABLE "tb_proposta_os"
    ADD CONSTRAINT "ck_pos_situacao" CHECK ("pos_situacao" IN ('enviada', 'aprovada', 'recusada', 'substituida')),
    ADD CONSTRAINT "ck_pos_decisao_recusa" CHECK ("pos_decisao_recusa" IS NULL OR "pos_decisao_recusa" IN ('reenviar', 'cancelar', 'manter_anterior')),
    ADD CONSTRAINT "ck_pos_versao" CHECK ("pos_versao" > 0);

ALTER TABLE "tb_reembolso" ADD CONSTRAINT "ck_rem_valor" CHECK ("rem_valor" > 0);
ALTER TABLE "tb_reembolso_pagamento" ADD CONSTRAINT "ck_rpg_valor" CHECK ("rpg_valor" > 0);

-- ------------------------------------------------------------
-- Status de reaprovação para os tipos de OS sem etapa de aprovação (OS sem orçamento). A detecção de
-- "exige orçamento" continua sendo a existência de "Ag. Aprovação", que este status não altera.
-- ------------------------------------------------------------
INSERT INTO "tb_status_os" ("tb_tipo_os_tos_id", "sos_nome", "sos_descricao", "sos_ordem_fluxo", "sos_terminal")
SELECT t."tos_id", 'Ag. Reaprovação', 'Alteração de serviços ou peças aguardando nova aprovação do cliente.', NULL, FALSE
  FROM "tb_tipo_os" t
 WHERE NOT EXISTS (SELECT 1 FROM "tb_status_os" s WHERE s."tb_tipo_os_tos_id" = t."tos_id" AND s."sos_nome" = 'Ag. Aprovação')
   AND NOT EXISTS (SELECT 1 FROM "tb_status_os" s WHERE s."tb_tipo_os_tos_id" = t."tos_id" AND s."sos_nome" = 'Ag. Reaprovação');

-- ------------------------------------------------------------
-- Versão 1 das propostas já enviadas antes desta migração (os itens são os registrados na OS neste momento)
-- ------------------------------------------------------------
INSERT INTO "tb_proposta_os" (
    "tb_ordem_servico_ods_id", "pos_versao", "pos_situacao", "pos_reaprovacao",
    "pos_valor_servicos", "pos_valor_pecas", "pos_valor_total", "pos_itens",
    "pos_dt_envio", "tb_usuario_usu_id_envio", "pos_dt_decisao", "tb_usuario_usu_id_decisao", "pos_motivo_recusa"
)
SELECT o."ods_id", 1,
       CASE o."ods_situacao_orcamento" WHEN 'aprovado' THEN 'aprovada' WHEN 'recusado' THEN 'recusada'
                                       WHEN 'enviado' THEN 'enviada' ELSE 'substituida' END,
       FALSE,
       o."ods_valor_servicos", o."ods_valor_pecas",
       CASE WHEN o."ods_situacao_orcamento" = 'aprovado' AND o."ods_valor_aprovado" IS NOT NULL
            THEN o."ods_valor_aprovado" ELSE o."ods_valor_orcado" END,
       jsonb_build_object(
           'servicos', COALESCE((SELECT jsonb_agg(jsonb_build_object(
                   'tipoServicoId', i."tb_tipo_servico_tps_id", 'nome', ts."tps_nome", 'quantidade', i."ios_quantidade",
                   'valorUni', i."ios_valor_uni", 'valorTotal', i."ios_valor_total", 'situacao', 'vigente') ORDER BY i."ios_data_registro")
                FROM "tb_item_servico_os" i JOIN "tb_tipo_servico" ts ON ts."tps_id" = i."tb_tipo_servico_tps_id"
               WHERE i."tb_ordem_servico_ods_id" = o."ods_id"), '[]'::jsonb),
           'pecas', COALESCE((SELECT jsonb_agg(jsonb_build_object(
                   'pecaId', p."tb_peca_pec_id", 'nome', pc."pec_nome", 'quantidade', p."ppo_qtd",
                   'valorUni', p."ppo_val_uni_cobrado", 'valorTotal', p."ppo_valor_total", 'cobrado', TRUE, 'situacao', 'vigente') ORDER BY p."ppo_dt_registro")
                FROM "tb_peca_por_os" p JOIN "tb_peca" pc ON pc."pec_id" = p."tb_peca_pec_id"
               WHERE p."tb_ordem_servico_ods_id" = o."ods_id"), '[]'::jsonb)
       ),
       COALESCE(envio."hso_dt_alteracao", o."ods_dt_criacao"),
       COALESCE(envio."tb_usuario_usu_id", o."tb_usuario_usu_id"),
       CASE WHEN o."ods_situacao_orcamento" IN ('aprovado', 'recusado') THEN COALESCE(decisao."hso_dt_alteracao", o."ods_data_aprovacao") END,
       CASE WHEN o."ods_situacao_orcamento" IN ('aprovado', 'recusado') THEN decisao."tb_usuario_usu_id" END,
       CASE WHEN o."ods_situacao_orcamento" = 'recusado' THEN decisao."hso_observacao" END
  FROM "tb_ordem_servico" o
  LEFT JOIN LATERAL (
        SELECT h."hso_dt_alteracao", h."tb_usuario_usu_id" FROM "tb_historico_status_os" h
         WHERE h."tb_ordem_servico_ods_id" = o."ods_id" AND h."hso_evento" IN ('proposta_enviada', 'proposta_reenviada')
         ORDER BY h."hso_dt_alteracao" DESC LIMIT 1) envio ON TRUE
  LEFT JOIN LATERAL (
        SELECT h."hso_dt_alteracao", h."tb_usuario_usu_id", h."hso_observacao" FROM "tb_historico_status_os" h
         WHERE h."tb_ordem_servico_ods_id" = o."ods_id" AND h."hso_evento" IN ('orcamento_aprovado', 'orcamento_recusado')
         ORDER BY h."hso_dt_alteracao" DESC LIMIT 1) decisao ON TRUE
 WHERE o."ods_valor_orcado" IS NOT NULL;
