-- AlterTable
ALTER TABLE "tb_historico_status_os" ADD COLUMN     "hso_evento" VARCHAR(40) NOT NULL DEFAULT 'status';

-- AlterTable
ALTER TABLE "tb_ordem_servico" ADD COLUMN     "ods_acessorios" VARCHAR(500),
ADD COLUMN     "ods_observacoes_tecnicas" TEXT,
ADD COLUMN     "ods_situacao_orcamento" VARCHAR(20),
ADD COLUMN     "ods_valor_aprovado" DECIMAL(12,2),
ADD COLUMN     "ods_valor_orcado" DECIMAL(12,2),
ADD COLUMN     "ods_valor_pago" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "ods_valor_servicos" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "tb_usuario_usu_id_tecnico" UUID;

-- AlterTable
ALTER TABLE "tb_peca_por_os" ADD COLUMN     "ppo_estoque_baixado" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "idx_os_tecnico" ON "tb_ordem_servico"("tb_usuario_usu_id_tecnico");

-- CreateIndex
CREATE INDEX "idx_os_status" ON "tb_ordem_servico"("tb_status_os_sos_id");

-- AddForeignKey
ALTER TABLE "tb_ordem_servico" ADD CONSTRAINT "fk_os_tecnico" FOREIGN KEY ("tb_usuario_usu_id_tecnico") REFERENCES "tb_usuario"("usu_id") ON DELETE SET NULL ON UPDATE CASCADE;