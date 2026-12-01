/*
  Warnings:

  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_caixa` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_cliente` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_equipamento` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_fechamento_caixa` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_forma_pagamento` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_fornecedor` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_historico_status_os` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_imagem` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_item_servico_os` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_lancamento_caixa` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_log` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_movimentacao_estoque` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_notificacao` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_ordem_servico` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_pagamento` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_peca` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_peca_por_os` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_produto` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_produto_venda` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_status_os` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_status_pagamento` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_tipo_equipamento` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_tipo_movimentacao` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_tipo_os` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_tipo_servico` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_transicao_status_os_permitida` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_usuario` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_usuario_token` table. All the data in the column will be lost.
  - You are about to drop the column `tb_assistencia_ass_id` on the `tb_venda` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[fpg_nome]` on the table `tb_forma_pagamento` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ods_numero]` on the table `tb_ordem_servico` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tb_tipo_os_tos_id,sos_nome]` on the table `tb_status_os` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[spg_nome]` on the table `tb_status_pagamento` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[teq_descricao]` on the table `tb_tipo_equipamento` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tmv_nome]` on the table `tb_tipo_movimentacao` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tos_nome]` on the table `tb_tipo_os` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tps_nome]` on the table `tb_tipo_servico` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tb_status_os_de_sos_id,tb_status_os_para_sos_id]` on the table `tb_transicao_status_os_permitida` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[usu_email]` on the table `tb_usuario` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ven_numero]` on the table `tb_venda` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "tb_caixa" DROP CONSTRAINT "tb_caixa_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_cliente" DROP CONSTRAINT "tb_cliente_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_equipamento" DROP CONSTRAINT "fk_equipamento_cliente";

-- DropForeignKey
ALTER TABLE "tb_equipamento" DROP CONSTRAINT "fk_equipamento_tipo_equipamento";

-- DropForeignKey
ALTER TABLE "tb_equipamento" DROP CONSTRAINT "tb_equipamento_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_fechamento_caixa" DROP CONSTRAINT "fk_fechamento_abertura";

-- DropForeignKey
ALTER TABLE "tb_fechamento_caixa" DROP CONSTRAINT "fk_fechamento_fechamento";

-- DropForeignKey
ALTER TABLE "tb_fechamento_caixa" DROP CONSTRAINT "tb_fechamento_caixa_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_fechamento_caixa" DROP CONSTRAINT "tb_fechamento_caixa_tb_assistencia_ass_id_tb_caixa_cai_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_forma_pagamento" DROP CONSTRAINT "tb_forma_pagamento_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_fornecedor" DROP CONSTRAINT "tb_fornecedor_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_historico_status_os" DROP CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_historico_status_os" DROP CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_tb_ordem_serv_fkey";

-- DropForeignKey
ALTER TABLE "tb_historico_status_os" DROP CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_tb_status_os__fkey";

-- DropForeignKey
ALTER TABLE "tb_historico_status_os" DROP CONSTRAINT "tb_historico_status_os_tb_assistencia_ass_id_tb_usuario_us_fkey";

-- DropForeignKey
ALTER TABLE "tb_imagem" DROP CONSTRAINT "tb_imagem_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_imagem" DROP CONSTRAINT "tb_imagem_tb_assistencia_ass_id_tb_ordem_servico_ods_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_item_servico_os" DROP CONSTRAINT "tb_item_servico_os_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_item_servico_os" DROP CONSTRAINT "tb_item_servico_os_tb_assistencia_ass_id_tb_ordem_servico__fkey";

-- DropForeignKey
ALTER TABLE "tb_item_servico_os" DROP CONSTRAINT "tb_item_servico_os_tb_assistencia_ass_id_tb_tipo_servico_t_fkey";

-- DropForeignKey
ALTER TABLE "tb_lancamento_caixa" DROP CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_lancamento_caixa" DROP CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_caixa_cai_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_lancamento_caixa" DROP CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_fechamento_ca_fkey";

-- DropForeignKey
ALTER TABLE "tb_lancamento_caixa" DROP CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_usuario_usu_i_fkey";

-- DropForeignKey
ALTER TABLE "tb_lancamento_caixa" DROP CONSTRAINT "tb_lancamento_caixa_tb_assistencia_ass_id_tb_venda_ven_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_log" DROP CONSTRAINT "tb_log_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_log" DROP CONSTRAINT "tb_log_tb_assistencia_ass_id_tb_usuario_usu_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_fornecedo_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_ordem_ser_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_peca_pec__fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_produto_p_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_tipo_movi_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_usuario_u_fkey";

-- DropForeignKey
ALTER TABLE "tb_movimentacao_estoque" DROP CONSTRAINT "tb_movimentacao_estoque_tb_assistencia_ass_id_tb_venda_ven_fkey";

-- DropForeignKey
ALTER TABLE "tb_notificacao" DROP CONSTRAINT "tb_notificacao_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_notificacao" DROP CONSTRAINT "tb_notificacao_tb_assistencia_ass_id_tb_cliente_cli_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_ordem_servico" DROP CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_ordem_servico" DROP CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_cliente_cli_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_ordem_servico" DROP CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_equipamento_equ__fkey";

-- DropForeignKey
ALTER TABLE "tb_ordem_servico" DROP CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_status_os_sos_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_ordem_servico" DROP CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_tipo_os_tos_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_ordem_servico" DROP CONSTRAINT "tb_ordem_servico_tb_assistencia_ass_id_tb_usuario_usu_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_pagamento" DROP CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_pagamento" DROP CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_caixa_cai_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_pagamento" DROP CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_forma_pagamento_fpg__fkey";

-- DropForeignKey
ALTER TABLE "tb_pagamento" DROP CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_status_pagamento_spg_fkey";

-- DropForeignKey
ALTER TABLE "tb_pagamento" DROP CONSTRAINT "tb_pagamento_tb_assistencia_ass_id_tb_venda_ven_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_peca" DROP CONSTRAINT "tb_peca_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_peca" DROP CONSTRAINT "tb_peca_tb_assistencia_ass_id_tb_fornecedor_for_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_peca_por_os" DROP CONSTRAINT "tb_peca_por_os_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_peca_por_os" DROP CONSTRAINT "tb_peca_por_os_tb_assistencia_ass_id_tb_ordem_servico_ods__fkey";

-- DropForeignKey
ALTER TABLE "tb_peca_por_os" DROP CONSTRAINT "tb_peca_por_os_tb_assistencia_ass_id_tb_peca_pec_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_produto" DROP CONSTRAINT "tb_produto_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_produto" DROP CONSTRAINT "tb_produto_tb_assistencia_ass_id_tb_fornecedor_for_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_produto_venda" DROP CONSTRAINT "tb_produto_venda_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_produto_venda" DROP CONSTRAINT "tb_produto_venda_tb_assistencia_ass_id_tb_produto_pro_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_produto_venda" DROP CONSTRAINT "tb_produto_venda_tb_assistencia_ass_id_tb_venda_ven_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_status_os" DROP CONSTRAINT "tb_status_os_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_status_os" DROP CONSTRAINT "tb_status_os_tb_assistencia_ass_id_tb_tipo_os_tos_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_status_pagamento" DROP CONSTRAINT "tb_status_pagamento_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_tipo_equipamento" DROP CONSTRAINT "tb_tipo_equipamento_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_tipo_movimentacao" DROP CONSTRAINT "tb_tipo_movimentacao_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_tipo_os" DROP CONSTRAINT "tb_tipo_os_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_tipo_servico" DROP CONSTRAINT "tb_tipo_servico_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" DROP CONSTRAINT "fk_transicao_status_os_de";

-- DropForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" DROP CONSTRAINT "fk_transicao_status_os_para";

-- DropForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" DROP CONSTRAINT "tb_transicao_status_os_permitida_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_usuario" DROP CONSTRAINT "tb_usuario_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_usuario_token" DROP CONSTRAINT "tb_usuario_token_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_usuario_token" DROP CONSTRAINT "tb_usuario_token_tb_assistencia_ass_id_tb_usuario_usu_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_venda" DROP CONSTRAINT "tb_venda_tb_assistencia_ass_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_venda" DROP CONSTRAINT "tb_venda_tb_assistencia_ass_id_tb_cliente_cli_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_venda" DROP CONSTRAINT "tb_venda_tb_assistencia_ass_id_tb_ordem_servico_ods_id_fkey";

-- DropForeignKey
ALTER TABLE "tb_venda" DROP CONSTRAINT "tb_venda_tb_assistencia_ass_id_tb_usuario_usu_id_fkey";

-- DropIndex
DROP INDEX "uq_caixa_tenant";

-- DropIndex
DROP INDEX "uq_cliente_tenant";

-- DropIndex
DROP INDEX "uq_equipamento_tenant";

-- DropIndex
DROP INDEX "uq_fechamento_tenant";

-- DropIndex
DROP INDEX "uq_forma_pag_nome";

-- DropIndex
DROP INDEX "uq_forma_pag_tenant";

-- DropIndex
DROP INDEX "uq_fornecedor_tenant";

-- DropIndex
DROP INDEX "uq_os_numero_tenant";

-- DropIndex
DROP INDEX "uq_os_tenant";

-- DropIndex
DROP INDEX "uq_peca_tenant";

-- DropIndex
DROP INDEX "uq_produto_tenant";

-- DropIndex
DROP INDEX "uq_status_os_nome";

-- DropIndex
DROP INDEX "uq_status_os_tenant";

-- DropIndex
DROP INDEX "uq_status_pag_nome";

-- DropIndex
DROP INDEX "uq_status_pag_tenant";

-- DropIndex
DROP INDEX "uq_tipo_equip_nome";

-- DropIndex
DROP INDEX "uq_tipo_equip_tenant";

-- DropIndex
DROP INDEX "uq_tipo_mov_nome";

-- DropIndex
DROP INDEX "uq_tipo_mov_tenant";

-- DropIndex
DROP INDEX "uq_tipo_os_nome";

-- DropIndex
DROP INDEX "uq_tipo_os_tenant";

-- DropIndex
DROP INDEX "uq_tipo_servico_nome";

-- DropIndex
DROP INDEX "uq_tipo_servico_tenant";

-- DropIndex
DROP INDEX "uq_transicao";

-- DropIndex
DROP INDEX "uq_usuario_email_tenant";

-- DropIndex
DROP INDEX "uq_usuario_tenant";

-- DropIndex
DROP INDEX "uq_venda_numero_tenant";

-- DropIndex
DROP INDEX "uq_venda_tenant";

-- AlterTable
ALTER TABLE "tb_caixa" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_cliente" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_equipamento" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_fechamento_caixa" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_forma_pagamento" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_fornecedor" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_historico_status_os" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_imagem" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_item_servico_os" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_lancamento_caixa" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_log" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_movimentacao_estoque" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_notificacao" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_ordem_servico" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_pagamento" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_peca" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_peca_por_os" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_produto" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_produto_venda" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_status_os" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_status_pagamento" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_tipo_equipamento" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_tipo_movimentacao" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_tipo_os" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_tipo_servico" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_transicao_status_os_permitida" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_usuario" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_usuario_token" DROP COLUMN "tb_assistencia_ass_id";

-- AlterTable
ALTER TABLE "tb_venda" DROP COLUMN "tb_assistencia_ass_id";

-- CreateIndex
CREATE UNIQUE INDEX "uq_forma_pag_nome" ON "tb_forma_pagamento"("fpg_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_os_numero" ON "tb_ordem_servico"("ods_numero");

-- CreateIndex
CREATE UNIQUE INDEX "uq_status_os_nome" ON "tb_status_os"("tb_tipo_os_tos_id", "sos_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_status_pag_nome" ON "tb_status_pagamento"("spg_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_equip_nome" ON "tb_tipo_equipamento"("teq_descricao");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_mov_nome" ON "tb_tipo_movimentacao"("tmv_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_os_nome" ON "tb_tipo_os"("tos_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tipo_servico_nome" ON "tb_tipo_servico"("tps_nome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_transicao" ON "tb_transicao_status_os_permitida"("tb_status_os_de_sos_id", "tb_status_os_para_sos_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_usuario_email" ON "tb_usuario"("usu_email");

-- CreateIndex
CREATE UNIQUE INDEX "uq_venda_numero" ON "tb_venda"("ven_numero");

-- AddForeignKey
ALTER TABLE "tb_usuario_token" ADD CONSTRAINT "tb_usuario_token_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_equipamento" ADD CONSTRAINT "fk_equipamento_tipo_equipamento" FOREIGN KEY ("tb_tipo_equipamento_teq_id") REFERENCES "tb_tipo_equipamento"("teq_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_equipamento" ADD CONSTRAINT "fk_equipamento_cliente" FOREIGN KEY ("tb_cliente_cli_id") REFERENCES "tb_cliente"("cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_status_os" ADD CONSTRAINT "tb_status_os_tb_tipo_os_tos_id_fkey" FOREIGN KEY ("tb_tipo_os_tos_id") REFERENCES "tb_tipo_os"("tos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" ADD CONSTRAINT "fk_transicao_status_os_de" FOREIGN KEY ("tb_status_os_de_sos_id") REFERENCES "tb_status_os"("sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_transicao_status_os_permitida" ADD CONSTRAINT "fk_transicao_status_os_para" FOREIGN KEY ("tb_status_os_para_sos_id") REFERENCES "tb_status_os"("sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca" ADD CONSTRAINT "tb_peca_tb_fornecedor_for_id_fkey" FOREIGN KEY ("tb_fornecedor_for_id") REFERENCES "tb_fornecedor"("for_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto" ADD CONSTRAINT "tb_produto_tb_fornecedor_for_id_fkey" FOREIGN KEY ("tb_fornecedor_for_id") REFERENCES "tb_fornecedor"("for_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_equipamento_equ_id_fkey" FOREIGN KEY ("tb_equipamento_equ_id") REFERENCES "tb_equipamento"("equ_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_cliente_cli_id_fkey" FOREIGN KEY ("tb_cliente_cli_id") REFERENCES "tb_cliente"("cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_tipo_os_tos_id_fkey" FOREIGN KEY ("tb_tipo_os_tos_id") REFERENCES "tb_tipo_os"("tos_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "tb_ordem_servico_tb_status_os_sos_id_fkey" FOREIGN KEY ("tb_status_os_sos_id") REFERENCES "tb_status_os"("sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_status_os_sos_id_fkey" FOREIGN KEY ("tb_status_os_sos_id") REFERENCES "tb_status_os"("sos_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_historico_status_os" ADD CONSTRAINT "tb_historico_status_os_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_imagem" ADD CONSTRAINT "tb_imagem_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_item_servico_os" ADD CONSTRAINT "tb_item_servico_os_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_item_servico_os" ADD CONSTRAINT "tb_item_servico_os_tb_tipo_servico_tps_id_fkey" FOREIGN KEY ("tb_tipo_servico_tps_id") REFERENCES "tb_tipo_servico"("tps_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca_por_os" ADD CONSTRAINT "tb_peca_por_os_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_peca_por_os" ADD CONSTRAINT "tb_peca_por_os_tb_peca_pec_id_fkey" FOREIGN KEY ("tb_peca_pec_id") REFERENCES "tb_peca"("pec_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_venda" ADD CONSTRAINT "tb_venda_tb_cliente_cli_id_fkey" FOREIGN KEY ("tb_cliente_cli_id") REFERENCES "tb_cliente"("cli_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto_venda" ADD CONSTRAINT "tb_produto_venda_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_venda_ven_id") REFERENCES "tb_venda"("ven_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_produto_venda" ADD CONSTRAINT "tb_produto_venda_tb_produto_pro_id_fkey" FOREIGN KEY ("tb_produto_pro_id") REFERENCES "tb_produto"("pro_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_venda_ven_id") REFERENCES "tb_venda"("ven_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_forma_pagamento_fpg_id_fkey" FOREIGN KEY ("tb_forma_pagamento_fpg_id") REFERENCES "tb_forma_pagamento"("fpg_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_status_pagamento_spg_id_fkey" FOREIGN KEY ("tb_status_pagamento_spg_id") REFERENCES "tb_status_pagamento"("spg_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_pagamento" ADD CONSTRAINT "tb_pagamento_tb_caixa_cai_id_fkey" FOREIGN KEY ("tb_caixa_cai_id") REFERENCES "tb_caixa"("cai_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_tipo_movimentacao_tmv_id_fkey" FOREIGN KEY ("tb_tipo_movimentacao_tmv_id") REFERENCES "tb_tipo_movimentacao"("tmv_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_produto_pro_id_fkey" FOREIGN KEY ("tb_produto_pro_id") REFERENCES "tb_produto"("pro_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_peca_pec_id_fkey" FOREIGN KEY ("tb_peca_pec_id") REFERENCES "tb_peca"("pec_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_fornecedor_for_id_fkey" FOREIGN KEY ("tb_fornecedor_for_id") REFERENCES "tb_fornecedor"("for_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_ordem_servico_ods_id_fkey" FOREIGN KEY ("tb_ordem_servico_ods_id") REFERENCES "tb_ordem_servico"("ods_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_venda_ven_id") REFERENCES "tb_venda"("ven_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_movimentacao_estoque" ADD CONSTRAINT "tb_movimentacao_estoque_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_caixa_cai_id_fkey" FOREIGN KEY ("tb_caixa_cai_id") REFERENCES "tb_caixa"("cai_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_venda_ven_id_fkey" FOREIGN KEY ("tb_venda_ven_id") REFERENCES "tb_venda"("ven_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_lancamento_caixa" ADD CONSTRAINT "tb_lancamento_caixa_tb_fechamento_caixa_fec_id_fkey" FOREIGN KEY ("tb_fechamento_caixa_fec_id") REFERENCES "tb_fechamento_caixa"("fec_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "tb_fechamento_caixa_tb_caixa_cai_id_fkey" FOREIGN KEY ("tb_caixa_cai_id") REFERENCES "tb_caixa"("cai_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "fk_fechamento_abertura" FOREIGN KEY ("tb_usuario_usu_id_abertura") REFERENCES "tb_usuario"("usu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_fechamento_caixa" ADD CONSTRAINT "fk_fechamento_fechamento" FOREIGN KEY ("tb_usuario_usu_id_fechamento") REFERENCES "tb_usuario"("usu_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_log" ADD CONSTRAINT "tb_log_tb_usuario_usu_id_fkey" FOREIGN KEY ("tb_usuario_usu_id") REFERENCES "tb_usuario"("usu_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tb_notificacao" ADD CONSTRAINT "tb_notificacao_tb_cliente_cli_id_fkey" FOREIGN KEY ("tb_cliente_cli_id") REFERENCES "tb_cliente"("cli_id") ON DELETE RESTRICT ON UPDATE CASCADE;
