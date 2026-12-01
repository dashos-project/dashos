-- CreateTable
CREATE TABLE "tb_assistencia" (
    "ass_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ass_razao_social" VARCHAR(150) NOT NULL,
    "ass_nome_fantasia" VARCHAR(150) NOT NULL,
    "ass_cnpj" VARCHAR(18),
    "ass_email" VARCHAR(180),
    "ass_telefone" VARCHAR(20),
    "ass_logradouro" VARCHAR(150),
    "ass_numero" VARCHAR(20),
    "ass_complemento" VARCHAR(100),
    "ass_bairro" VARCHAR(100),
    "ass_cidade" VARCHAR(100),
    "ass_estado" VARCHAR(50),
    "ass_cep" VARCHAR(10),
    "ass_prox_numero_os" INTEGER NOT NULL DEFAULT 1,
    "ass_prox_numero_venda" INTEGER NOT NULL DEFAULT 1,
    "ass_ativo" BOOLEAN NOT NULL DEFAULT true,
    "ass_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ass_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_assistencia_pkey" PRIMARY KEY ("ass_id")
);

-- CreateTable
CREATE TABLE "tb_perfil" (
    "per_id" SERIAL NOT NULL,
    "per_nome" VARCHAR(50) NOT NULL,

    CONSTRAINT "tb_perfil_pkey" PRIMARY KEY ("per_id")
);

-- CreateTable
CREATE TABLE "tb_perfil_permissao" (
    "ppm_id" SERIAL NOT NULL,
    "tb_perfil_per_id" INTEGER NOT NULL,
    "ppm_permissao" VARCHAR(100) NOT NULL,

    CONSTRAINT "tb_perfil_permissao_pkey" PRIMARY KEY ("ppm_id")
);

-- CreateTable
CREATE TABLE "tb_usuario" (
    "usu_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_perfil_per_id" INTEGER NOT NULL,
    "usu_nome_completo" VARCHAR(150) NOT NULL,
    "usu_email" VARCHAR(180) NOT NULL,
    "usu_senha" VARCHAR(255) NOT NULL,
    "usu_telefone" VARCHAR(20),
    "usu_ativo" BOOLEAN NOT NULL DEFAULT true,
    "usu_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usu_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_usuario_pkey" PRIMARY KEY ("usu_id")
);

-- CreateTable
CREATE TABLE "tb_usuario_token" (
    "tok_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_usuario_usu_id" UUID NOT NULL,
    "tok_hash" VARCHAR(255) NOT NULL,
    "tok_tipo" VARCHAR(30) NOT NULL,
    "tok_ip" VARCHAR(45),
    "tok_user_agent" VARCHAR(255),
    "tok_expira_em" TIMESTAMPTZ NOT NULL,
    "tok_usado_em" TIMESTAMPTZ,
    "tok_revogado_em" TIMESTAMPTZ,
    "tok_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_usuario_token_pkey" PRIMARY KEY ("tok_id")
);

-- CreateTable
CREATE TABLE "tb_cliente" (
    "cli_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "cli_nome" VARCHAR(150) NOT NULL,
    "cli_tipo" CHAR(1) NOT NULL,
    "cli_cpf_cnpj" VARCHAR(18),
    "cli_tel_1" VARCHAR(20),
    "cli_tel_2" VARCHAR(20),
    "cli_email" VARCHAR(180),
    "cli_obs" TEXT,
    "cli_ativo" BOOLEAN NOT NULL DEFAULT true,
    "cli_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cli_dt_atualizacao" TIMESTAMPTZ,
    "cli_logradouro" VARCHAR(150),
    "cli_numero" VARCHAR(20),
    "cli_complemento" VARCHAR(100),
    "cli_bairro" VARCHAR(100),
    "cli_cidade" VARCHAR(100),
    "cli_estado" VARCHAR(50),
    "cli_cep" VARCHAR(10),

    CONSTRAINT "tb_cliente_pkey" PRIMARY KEY ("cli_id")
);

-- CreateTable
CREATE TABLE "tb_tipo_equipamento" (
    "teq_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "teq_descricao" VARCHAR(100) NOT NULL,

    CONSTRAINT "tb_tipo_equipamento_pkey" PRIMARY KEY ("teq_id")
);

-- CreateTable
CREATE TABLE "tb_equipamento" (
    "equ_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_tipo_equipamento_teq_id" INTEGER NOT NULL,
    "tb_cliente_cli_id" UUID NOT NULL,
    "equ_nome" VARCHAR(120),
    "equ_marca" VARCHAR(80),
    "equ_modelo" VARCHAR(100),
    "equ_cor" VARCHAR(40),
    "equ_serie_imei" VARCHAR(80),
    "equ_codigo_etiqueta" VARCHAR(40),
    "equ_ativo" BOOLEAN NOT NULL DEFAULT true,
    "equ_dt_cadastro" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "equ_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_equipamento_pkey" PRIMARY KEY ("equ_id")
);

-- CreateTable
CREATE TABLE "tb_tipo_os" (
    "tos_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tos_nome" VARCHAR(80) NOT NULL,
    "tos_descricao" VARCHAR(255),

    CONSTRAINT "tb_tipo_os_pkey" PRIMARY KEY ("tos_id")
);

-- CreateTable
CREATE TABLE "tb_status_os" (
    "sos_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_tipo_os_tos_id" INTEGER NOT NULL,
    "sos_nome" VARCHAR(80) NOT NULL,
    "sos_descricao" VARCHAR(255),
    "sos_ordem_fluxo" INTEGER,
    "sos_terminal" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tb_status_os_pkey" PRIMARY KEY ("sos_id")
);

-- CreateTable
CREATE TABLE "tb_transicao_status_os_permitida" (
    "tsp_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_status_os_de_sos_id" INTEGER NOT NULL,
    "tb_status_os_para_sos_id" INTEGER NOT NULL,

    CONSTRAINT "tb_transicao_status_os_permitida_pkey" PRIMARY KEY ("tsp_id")
);

-- CreateTable
CREATE TABLE "tb_tipo_servico" (
    "tps_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tps_nome" VARCHAR(120) NOT NULL,
    "tps_descricao" TEXT,
    "tps_preco_base" DECIMAL(12,2),
    "tps_prazo_estimado_horas" INTEGER,
    "tps_garantia_dias" INTEGER,
    "tps_ativo" BOOLEAN NOT NULL DEFAULT true,
    "tps_data_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tps_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_tipo_servico_pkey" PRIMARY KEY ("tps_id")
);

-- CreateTable
CREATE TABLE "tb_fornecedor" (
    "for_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "for_nome_fantasia" VARCHAR(150) NOT NULL,
    "for_cnpj" VARCHAR(18),
    "for_telefone" VARCHAR(20),
    "for_email" VARCHAR(180),
    "for_contato_responsavel" VARCHAR(120),
    "for_observacoes" TEXT,
    "for_ativo" BOOLEAN NOT NULL DEFAULT true,
    "for_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "for_dt_atualizacao" TIMESTAMPTZ,
    "for_logradouro" VARCHAR(150),
    "for_numero" VARCHAR(20),
    "for_complemento" VARCHAR(100),
    "for_bairro" VARCHAR(100),
    "for_cidade" VARCHAR(100),
    "for_estado" VARCHAR(50),
    "for_cep" VARCHAR(10),

    CONSTRAINT "tb_fornecedor_pkey" PRIMARY KEY ("for_id")
);

-- CreateTable
CREATE TABLE "tb_peca" (
    "pec_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_fornecedor_for_id" UUID,
    "pec_cod" VARCHAR(50),
    "pec_nome" VARCHAR(150) NOT NULL,
    "pec_desc" TEXT,
    "pec_marca_compativel" VARCHAR(80),
    "pec_modelo_compativel" VARCHAR(80),
    "pec_preco_custo" DECIMAL(12,2),
    "pec_preco_venda" DECIMAL(12,2),
    "pec_estoque_atual" INTEGER NOT NULL DEFAULT 0,
    "pec_estoque_minimo" INTEGER NOT NULL DEFAULT 0,
    "pec_localizacao" VARCHAR(80),
    "pec_ativo" BOOLEAN NOT NULL DEFAULT true,
    "pec_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pec_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_peca_pkey" PRIMARY KEY ("pec_id")
);

-- CreateTable
CREATE TABLE "tb_tipo_movimentacao" (
    "tmv_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tmv_nome" VARCHAR(80) NOT NULL,
    "tmv_tipo" CHAR(1) NOT NULL,
    "tmv_desc" VARCHAR(255),

    CONSTRAINT "tb_tipo_movimentacao_pkey" PRIMARY KEY ("tmv_id")
);

-- CreateTable
CREATE TABLE "tb_produto" (
    "pro_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_fornecedor_for_id" UUID,
    "pro_cod" VARCHAR(50),
    "pro_nome" VARCHAR(150) NOT NULL,
    "pro_desc" TEXT,
    "pro_categoria" VARCHAR(100),
    "pro_preco_custo" DECIMAL(12,2),
    "pro_preco_venda" DECIMAL(12,2),
    "pro_estoque_atual" INTEGER NOT NULL DEFAULT 0,
    "pro_estoque_minimo" INTEGER NOT NULL DEFAULT 0,
    "pro_localizacao" VARCHAR(80),
    "pro_ativo" BOOLEAN NOT NULL DEFAULT true,
    "pro_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pro_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_produto_pkey" PRIMARY KEY ("pro_id")
);

-- CreateTable
CREATE TABLE "tb_ordem_servico" (
    "ods_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_usuario_usu_id" UUID NOT NULL,
    "tb_equipamento_equ_id" UUID NOT NULL,
    "tb_cliente_cli_id" UUID NOT NULL,
    "tb_tipo_os_tos_id" INTEGER,
    "tb_status_os_sos_id" INTEGER NOT NULL,
    "ods_numero" INTEGER NOT NULL,
    "ods_problema" TEXT,
    "ods_diagnostico" TEXT,
    "ods_observacoes" TEXT,
    "ods_prazo_acordado" TIMESTAMPTZ,
    "ods_aprovado" BOOLEAN NOT NULL DEFAULT false,
    "ods_data_aprovacao" TIMESTAMPTZ,
    "ods_garantia_dias" INTEGER,
    "ods_garantia_expiracao" TIMESTAMPTZ,
    "ods_valor_pecas" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ods_valor_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ods_data_abertura" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ods_data_conclusao" TIMESTAMPTZ,
    "ods_data_cancelamento" TIMESTAMPTZ,
    "ods_motivo_cancelamento" TEXT,
    "ods_data_retirada" TIMESTAMPTZ,
    "ods_prazo_retirada" TIMESTAMPTZ,
    "ods_dt_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ods_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_ordem_servico_pkey" PRIMARY KEY ("ods_id")
);

-- CreateTable
CREATE TABLE "tb_historico_status_os" (
    "hso_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_ordem_servico_ods_id" UUID NOT NULL,
    "tb_status_os_sos_id" INTEGER NOT NULL,
    "tb_usuario_usu_id" UUID NOT NULL,
    "hso_observacao" TEXT,
    "hso_dt_alteracao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_historico_status_os_pkey" PRIMARY KEY ("hso_id")
);

-- CreateTable
CREATE TABLE "tb_imagem" (
    "ima_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_ordem_servico_ods_id" UUID NOT NULL,
    "ima_url" VARCHAR(500) NOT NULL,
    "ima_data_criacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_imagem_pkey" PRIMARY KEY ("ima_id")
);

-- CreateTable
CREATE TABLE "tb_item_servico_os" (
    "ios_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_ordem_servico_ods_id" UUID NOT NULL,
    "tb_tipo_servico_tps_id" INTEGER NOT NULL,
    "ios_descricao" TEXT,
    "ios_valor_uni" DECIMAL(12,2) NOT NULL,
    "ios_quantidade" INTEGER NOT NULL DEFAULT 1,
    "ios_valor_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ios_data_registro" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_item_servico_os_pkey" PRIMARY KEY ("ios_id")
);

-- CreateTable
CREATE TABLE "tb_peca_por_os" (
    "ppo_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_ordem_servico_ods_id" UUID NOT NULL,
    "tb_peca_pec_id" UUID NOT NULL,
    "ppo_qtd" DECIMAL(10,2) NOT NULL,
    "ppo_val_uni_custo" DECIMAL(12,2),
    "ppo_val_uni_cobrado" DECIMAL(12,2) NOT NULL,
    "ppo_valor_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ppo_dt_registro" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_peca_por_os_pkey" PRIMARY KEY ("ppo_id")
);

-- CreateTable
CREATE TABLE "tb_status_pagamento" (
    "spg_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "spg_nome" VARCHAR(80) NOT NULL,
    "spg_descricao" VARCHAR(255),

    CONSTRAINT "tb_status_pagamento_pkey" PRIMARY KEY ("spg_id")
);

-- CreateTable
CREATE TABLE "tb_forma_pagamento" (
    "fpg_id" SERIAL NOT NULL,
    "tb_assistencia_ass_id" UUID NOT NULL,
    "fpg_nome" VARCHAR(60) NOT NULL,
    "fpg_requer_troco" BOOLEAN NOT NULL DEFAULT false,
    "fpg_ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tb_forma_pagamento_pkey" PRIMARY KEY ("fpg_id")
);

-- CreateTable
CREATE TABLE "tb_venda" (
    "ven_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_usuario_usu_id" UUID NOT NULL,
    "tb_ordem_servico_ods_id" UUID,
    "tb_cliente_cli_id" UUID,
    "ven_numero" INTEGER NOT NULL,
    "ven_status" VARCHAR(50) NOT NULL DEFAULT 'aberta',
    "ven_desconto_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ven_valor_subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ven_valor_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "ven_observacoes" TEXT,
    "ven_data" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ven_data_cancelamento" TIMESTAMPTZ,
    "ven_motivo_cancelamento" TEXT,
    "ven_tipo" CHAR(1) NOT NULL,
    "ven_dt_atualizacao" TIMESTAMPTZ,

    CONSTRAINT "tb_venda_pkey" PRIMARY KEY ("ven_id")
);

-- CreateTable
CREATE TABLE "tb_produto_venda" (
    "prv_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_venda_ven_id" UUID NOT NULL,
    "tb_produto_pro_id" UUID NOT NULL,
    "prv_quantidade" INTEGER NOT NULL,
    "prv_valor_uni" DECIMAL(12,2) NOT NULL,
    "prv_valor_total" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "tb_produto_venda_pkey" PRIMARY KEY ("prv_id")
);

-- CreateTable
CREATE TABLE "tb_pagamento" (
    "pag_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_venda_ven_id" UUID NOT NULL,
    "tb_forma_pagamento_fpg_id" INTEGER NOT NULL,
    "tb_status_pagamento_spg_id" INTEGER NOT NULL,
    "tb_caixa_cai_id" UUID,
    "pag_valor_pago" DECIMAL(12,2) NOT NULL,
    "pag_troco" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "pag_parcelas" INTEGER NOT NULL DEFAULT 1,
    "pag_data" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_pagamento_pkey" PRIMARY KEY ("pag_id")
);

-- CreateTable
CREATE TABLE "tb_movimentacao_estoque" (
    "mve_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_tipo_movimentacao_tmv_id" INTEGER NOT NULL,
    "tb_produto_pro_id" UUID,
    "tb_peca_pec_id" UUID,
    "tb_fornecedor_for_id" UUID,
    "tb_ordem_servico_ods_id" UUID,
    "tb_venda_ven_id" UUID,
    "tb_usuario_usu_id" UUID NOT NULL,
    "mve_quantidade" INTEGER NOT NULL,
    "mve_custo_unitario" DECIMAL(12,2),
    "mve_custo_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "mve_obs" TEXT,
    "mve_dt_movimentacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_movimentacao_estoque_pkey" PRIMARY KEY ("mve_id")
);

-- CreateTable
CREATE TABLE "tb_caixa" (
    "cai_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "cai_nome" VARCHAR(100) NOT NULL,
    "cai_ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tb_caixa_pkey" PRIMARY KEY ("cai_id")
);

-- CreateTable
CREATE TABLE "tb_lancamento_caixa" (
    "lnc_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_usuario_usu_id" UUID NOT NULL,
    "tb_caixa_cai_id" UUID NOT NULL,
    "tb_venda_ven_id" UUID,
    "tb_fechamento_caixa_fec_id" UUID,
    "lnc_tipo" CHAR(1) NOT NULL,
    "lnc_descricao" VARCHAR(255),
    "lnc_categoria" VARCHAR(100),
    "lnc_valor" DECIMAL(12,2) NOT NULL,
    "lnc_dt_lancamento" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lnc_observacoes" TEXT,

    CONSTRAINT "tb_lancamento_caixa_pkey" PRIMARY KEY ("lnc_id")
);

-- CreateTable
CREATE TABLE "tb_fechamento_caixa" (
    "fec_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_caixa_cai_id" UUID NOT NULL,
    "tb_usuario_usu_id_abertura" UUID NOT NULL,
    "tb_usuario_usu_id_fechamento" UUID,
    "fec_saldo_abertura" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "fec_saldo_fechamento_informado" DECIMAL(12,2),
    "fec_saldo_fechamento_calculado" DECIMAL(12,2),
    "fec_diferenca" DECIMAL(12,2),
    "fec_dt_abertura" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fec_dt_fechamento" TIMESTAMPTZ,
    "fec_observacoes" TEXT,

    CONSTRAINT "tb_fechamento_caixa_pkey" PRIMARY KEY ("fec_id")
);

-- CreateTable
CREATE TABLE "tb_log" (
    "log_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_usuario_usu_id" UUID,
    "log_modulo" VARCHAR(100),
    "log_operacao" VARCHAR(100),
    "log_entidade" VARCHAR(100),
    "log_origem_desc" TEXT,
    "log_dados_antigos" JSONB,
    "log_dados_novos" JSONB,
    "log_data_hora" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tb_log_pkey" PRIMARY KEY ("log_id")
);

-- CreateTable
CREATE TABLE "tb_notificacao" (
    "not_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tb_assistencia_ass_id" UUID NOT NULL,
    "tb_cliente_cli_id" UUID NOT NULL,
    "not_tipo" VARCHAR(80),
    "not_canal" VARCHAR(50) NOT NULL,
    "not_titulo" VARCHAR(255),
    "not_mensagem" TEXT,
    "not_status_envio" VARCHAR(50) NOT NULL DEFAULT 'pendente',
    "not_data_envio" TIMESTAMPTZ,

    CONSTRAINT "tb_notificacao_pkey" PRIMARY KEY ("not_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tb_assistencia_ass_cnpj_key" ON "tb_assistencia"("ass_cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "tb_perfil_per_nome_key" ON "tb_perfil"("per_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_perfil_permissao" ON "tb_perfil_permissao"("tb_perfil_per_id", "ppm_permissao");

-- CreateIndex
CREATE UNIQUE INDEX "uq_usuario_email_tenant" ON "tb_usuario"("tb_assistencia_ass_id", "usu_email");

-- CreateIndex
CREATE UNIQUE INDEX "uq_usuario_tenant" ON "tb_usuario"("tb_assistencia_ass_id", "usu_id");

-- CreateIndex
CREATE UNIQUE INDEX "tb_usuario_token_tok_hash_key" ON "tb_usuario_token"("tok_hash");

-- CreateIndex
CREATE UNIQUE INDEX "uq_cliente_tenant" ON "tb_cliente"("tb_assistencia_ass_id", "cli_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_equip_tenant" ON "tb_tipo_equipamento"("tb_assistencia_ass_id", "teq_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_equip_nome" ON "tb_tipo_equipamento"("tb_assistencia_ass_id", "teq_descricao");

-- CreateIndex
CREATE UNIQUE INDEX "uq_equipamento_tenant" ON "tb_equipamento"("tb_assistencia_ass_id", "equ_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_os_tenant" ON "tb_tipo_os"("tb_assistencia_ass_id", "tos_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_os_nome" ON "tb_tipo_os"("tb_assistencia_ass_id", "tos_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_status_os_tenant" ON "tb_status_os"("tb_assistencia_ass_id", "sos_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_status_os_nome" ON "tb_status_os"("tb_assistencia_ass_id", "tb_tipo_os_tos_id", "sos_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_transicao" ON "tb_transicao_status_os_permitida"("tb_assistencia_ass_id", "tb_status_os_de_sos_id", "tb_status_os_para_sos_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_servico_tenant" ON "tb_tipo_servico"("tb_assistencia_ass_id", "tps_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_servico_nome" ON "tb_tipo_servico"("tb_assistencia_ass_id", "tps_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fornecedor_tenant" ON "tb_fornecedor"("tb_assistencia_ass_id", "for_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_peca_tenant" ON "tb_peca"("tb_assistencia_ass_id", "pec_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_mov_tenant" ON "tb_tipo_movimentacao"("tb_assistencia_ass_id", "tmv_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_mov_nome" ON "tb_tipo_movimentacao"("tb_assistencia_ass_id", "tmv_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_produto_tenant" ON "tb_produto"("tb_assistencia_ass_id", "pro_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_os_tenant" ON "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_os_numero_tenant" ON "tb_ordem_servico"("tb_assistencia_ass_id", "ods_numero");

-- CreateIndex
CREATE UNIQUE INDEX "uq_status_pag_tenant" ON "tb_status_pagamento"("tb_assistencia_ass_id", "spg_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_status_pag_nome" ON "tb_status_pagamento"("tb_assistencia_ass_id", "spg_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_forma_pag_tenant" ON "tb_forma_pagamento"("tb_assistencia_ass_id", "fpg_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_forma_pag_nome" ON "tb_forma_pagamento"("tb_assistencia_ass_id", "fpg_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_venda_tenant" ON "tb_venda"("tb_assistencia_ass_id", "ven_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_venda_numero_tenant" ON "tb_venda"("tb_assistencia_ass_id", "ven_numero");

-- CreateIndex
CREATE UNIQUE INDEX "uq_caixa_tenant" ON "tb_caixa"("tb_assistencia_ass_id", "cai_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fechamento_tenant" ON "tb_fechamento_caixa"("tb_assistencia_ass_id", "fec_id");

-- AddForeignKey
ALTER TABLE "tb_perfil_permissao" ADD CONSTRAINT "tb_perfil_permissao_tb_perfil_per_id_fkey" FOREIGN KEY ("tb_perfil_per_id") REFERENCES "tb_perfil"("per_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_usuario" ADD CONSTRAINT "tb_usuario_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_usuario" ADD CONSTRAINT "tb_usuario_tb_perfil_per_id_fkey" FOREIGN KEY ("tb_perfil_per_id") REFERENCES "tb_perfil"("per_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_usuario_token" ADD CONSTRAINT "tb_usuario_token_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_usuario_token" ADD CONSTRAINT "tb_usuario_token_tb_assistencia_ass_id_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_cliente" ADD CONSTRAINT "tb_cliente_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_tipo_equipamento" ADD CONSTRAINT "tb_tipo_equipamento_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_equipamento" ADD CONSTRAINT "tb_equipamento_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_equipamento" ADD CONSTRAINT "fk_equipamento_tipo_equipamento" FOREIGN KEY ("tb_assistencia_ass_id", "tb_tipo_equipamento_teq_id") REFERENCES "tb_tipo_equipamento"("tb_assistencia_ass_id", "teq_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_equipamento" ADD CONSTRAINT "fk_equipamento_cliente" FOREIGN KEY ("tb_assistencia_ass_id", "tb_cliente_cli_id") REFERENCES "tb_cliente"("tb_assistencia_ass_id", "cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_tipo_os" ADD CONSTRAINT "tb_tipo_os_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_status_os" ADD CONSTRAINT "tb_status_os_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_status_os" ADD CONSTRAINT "tb_status_os_tb_assistencia_ass_id_tb_tipo_os_tos_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_tipo_os_tos_id") REFERENCES "tb_tipo_os"("tb_assistencia_ass_id", "tos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" ADD CONSTRAINT "tb_transicao_status_os_permitida_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" ADD CONSTRAINT "fk_transicao_status_os_de" FOREIGN KEY ("tb_assistencia_ass_id", "tb_status_os_de_sos_id") REFERENCES "tb_status_os"("tb_assistencia_ass_id", "sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" ADD CONSTRAINT "fk_transicao_status_os_para" FOREIGN KEY ("tb_assistencia_ass_id", "tb_status_os_para_sos_id") REFERENCES "tb_status_os"("tb_assistencia_ass_id", "sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_tipo_servico" ADD CONSTRAINT "tb_tipo_servico_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fornecedor" ADD CONSTRAINT "tb_fornecedor_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca" ADD CONSTRAINT "tb_peca_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca" ADD CONSTRAINT "tb_peca_tb_assistencia_ass_id_tb_fornecedor_for_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_fornecedor_for_id") REFERENCES "tb_fornecedor"("tb_assistencia_ass_id", "for_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_tipo_movimentacao" ADD CONSTRAINT "tb_tipo_movimentacao_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto" ADD CONSTRAINT "tb_produto_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto" ADD CONSTRAINT "tb_produto_tb_assistencia_ass_id_tb_fornecedor_for_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_fornecedor_for_id") REFERENCES "tb_fornecedor"("tb_assistencia_ass_id", "for_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_equipamento_equ__fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_equipamento_equ_id") REFERENCES "tb_equipamento"("tb_assistencia_ass_id", "equ_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_cliente_cli_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_cliente_cli_id") REFERENCES "tb_cliente"("tb_assistencia_ass_id", "cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_tipo_os_tos_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_tipo_os_tos_id") REFERENCES "tb_tipo_os"("tb_assistencia_ass_id", "tos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_status_os_sos_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_status_os_sos_id") REFERENCES "tb_status_os"("tb_assistencia_ass_id", "sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_tb_ordem_serv_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_tb_status_os__fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_status_os_sos_id") REFERENCES "tb_status_os"("tb_assistencia_ass_id", "sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_tb_usuario_us_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_imagem" ADD CONSTRAINT "tb_imagem_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_imagem" ADD CONSTRAINT "tb_imagem_tb_assistencia_ass_id_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_item_servico_os" ADD CONSTRAINT "tb_item_servico_os_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_item_servico_os" ADD CONSTRAINT "tb_item_servico_os_tb_assistencia_ass_id_tb_ordem_servico__fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_item_servico_os" ADD CONSTRAINT "tb_item_servico_os_tb_assistencia_ass_id_tb_tipo_servico_t_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_tipo_servico_tps_id") REFERENCES "tb_tipo_servico"("tb_assistencia_ass_id", "tps_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca_por_os" ADD CONSTRAINT "tb_peca_por_os_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca_por_os" ADD CONSTRAINT "tb_peca_por_os_tb_assistencia_ass_id_tb_ordem_servico_ods__fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca_por_os" ADD CONSTRAINT "tb_peca_por_os_tb_assistencia_ass_id_tb_peca_pec_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_peca_pec_id") REFERENCES "tb_peca"("tb_assistencia_ass_id", "pec_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_status_pagamento" ADD CONSTRAINT "tb_status_pagamento_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_forma_pagamento" ADD CONSTRAINT "tb_forma_pagamento_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_assistencia_ass_id_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_assistencia_ass_id_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_assistencia_ass_id_tb_cliente_cli_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_cliente_cli_id") REFERENCES "tb_cliente"("tb_assistencia_ass_id", "cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto_venda" ADD CONSTRAINT "tb_produto_venda_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto_venda" ADD CONSTRAINT "tb_produto_venda_tb_assistencia_ass_id_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_venda_ven_id") REFERENCES "tb_venda"("tb_assistencia_ass_id", "ven_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto_venda" ADD CONSTRAINT "tb_produto_venda_tb_assistencia_ass_id_tb_produto_pro_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_produto_pro_id") REFERENCES "tb_produto"("tb_assistencia_ass_id", "pro_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_venda_ven_id") REFERENCES "tb_venda"("tb_assistencia_ass_id", "ven_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_forma_pagamento_fpg__fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_forma_pagamento_fpg_id") REFERENCES "tb_forma_pagamento"("tb_assistencia_ass_id", "fpg_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_status_pagamento_spg_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_status_pagamento_spg_id") REFERENCES "tb_status_pagamento"("tb_assistencia_ass_id", "spg_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_caixa_cai_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_caixa_cai_id") REFERENCES "tb_caixa"("tb_assistencia_ass_id", "cai_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_tipo_movi_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_tipo_movimentacao_tmv_id") REFERENCES "tb_tipo_movimentacao"("tb_assistencia_ass_id", "tmv_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_produto_p_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_produto_pro_id") REFERENCES "tb_produto"("tb_assistencia_ass_id", "pro_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_peca_pec__fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_peca_pec_id") REFERENCES "tb_peca"("tb_assistencia_ass_id", "pec_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_fornecedo_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_fornecedor_for_id") REFERENCES "tb_fornecedor"("tb_assistencia_ass_id", "for_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_ordem_ser_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("tb_assistencia_ass_id", "ods_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_venda_ven_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_venda_ven_id") REFERENCES "tb_venda"("tb_assistencia_ass_id", "ven_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_usuario_u_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_caixa" ADD CONSTRAINT "tb_caixa_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_usuario_usu_i_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_caixa_cai_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_caixa_cai_id") REFERENCES "tb_caixa"("tb_assistencia_ass_id", "cai_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_venda_ven_id") REFERENCES "tb_venda"("tb_assistencia_ass_id", "ven_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_fechamento_ca_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_fechamento_caixa_fec_id") REFERENCES "tb_fechamento_caixa"("tb_assistencia_ass_id", "fec_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "tb_fechamento_caixa_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "tb_fechamento_caixa_tb_assistencia_ass_id_tb_caixa_cai_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_caixa_cai_id") REFERENCES "tb_caixa"("tb_assistencia_ass_id", "cai_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "fk_fechamento_abertura" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id_abertura") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "fk_fechamento_fechamento" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id_fechamento") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_log" ADD CONSTRAINT "tb_log_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_log" ADD CONSTRAINT "tb_log_tb_assistencia_ass_id_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_usuario_usu_id") REFERENCES "tb_usuario"("tb_assistencia_ass_id", "usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_notificacao" ADD CONSTRAINT "tb_notificacao_tb_assistencia_ass_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id") REFERENCES "tb_assistencia"("ass_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_notificacao" ADD CONSTRAINT "tb_notificacao_tb_assistencia_ass_id_tb_cliente_cli_id_fkey" FOREIGN KEY ("tb_assistencia_ass_id", "tb_cliente_cli_id") REFERENCES "tb_cliente"("tb_assistencia_ass_id", "cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;
