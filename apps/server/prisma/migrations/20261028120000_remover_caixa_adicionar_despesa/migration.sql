-- Remover referências de caixa dos pagamentos.
ALTER TABLE "tb_pagamento" DROP CONSTRAINT "tb_pagamento_tb_caixa_cai_id_fkey";
ALTER TABLE "tb_pagamento" DROP COLUMN "tb_caixa_cai_id";

-- Remover as tabelas antigas de caixa, preservando as migrations históricas.
DROP TABLE "tb_lancamento_caixa";
DROP TABLE "tb_fechamento_caixa";
DROP TABLE "tb_caixa";

-- Criar registro de despesas operacionais sem fornecedor e sem cancelamento.
CREATE TABLE "tb_despesa" (
    "des_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_usuario_usu_id" UUID NOT NULL,
    "tb_forma_pagamento_fpg_id" INTEGER NOT NULL,
    "des_categoria" VARCHAR(80) NOT NULL,
    "des_descricao" VARCHAR(255) NOT NULL,
    "des_valor" DECIMAL(12,2) NOT NULL,
    "des_data" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "des_documento" VARCHAR(100),
    "des_observacoes" TEXT,
    "des_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "des_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_despesa_pkey" PRIMARY KEY ("des_id"),
    CONSTRAINT "ck_despesa_valor_positivo" CHECK ("des_valor" > 0)
);

CREATE INDEX "idx_despesa_data" ON "tb_despesa"("des_data");
CREATE INDEX "idx_despesa_categoria_data" ON "tb_despesa"("des_categoria", "des_data");
CREATE INDEX "idx_despesa_usuario_data" ON "tb_despesa"("tb_usuario_usu_id", "des_data");

ALTER TABLE "tb_despesa"
    ADD CONSTRAINT "tb_despesa_tb_usuario_usu_id_fkey"
    FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tb_despesa"
    ADD CONSTRAINT "tb_despesa_tb_forma_pagamento_fpg_id_fkey"
    FOREIGN KEY ("tb_forma_pagamento_fpg_id") REFERENCES "tb_forma_pagamento"("fpg_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;