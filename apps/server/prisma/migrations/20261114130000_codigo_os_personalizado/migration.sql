-- Código da OS livre e único. As OS existentes recebem o código que já exibiam (OS-000001...), calculado como
-- codigoOs() da API: o número é completado com zeros à esquerda até 6 dígitos, sem truncar números maiores.
ALTER TABLE "tb_ordem_servico" ADD COLUMN "ods_codigo" VARCHAR(30);

UPDATE "tb_ordem_servico"
   SET "ods_codigo" = 'OS-' || CASE WHEN length("ods_numero"::text) >= 6 THEN "ods_numero"::text
                                    ELSE lpad("ods_numero"::text, 6, '0') END;

ALTER TABLE "tb_ordem_servico" ALTER COLUMN "ods_codigo" SET NOT NULL;
CREATE UNIQUE INDEX "uq_os_codigo" ON "tb_ordem_servico"("ods_codigo");

-- O número passa a existir só para as OS da sequência automática; códigos personalizados não ocupam a sequência.
ALTER TABLE "tb_ordem_servico" ALTER COLUMN "ods_numero" DROP NOT NULL;
