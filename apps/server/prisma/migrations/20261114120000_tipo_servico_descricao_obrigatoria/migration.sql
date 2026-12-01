UPDATE "tb_tipo_servico" SET "tps_descricao" = 'Reparo ou substituição da tela de smartphones e tablets.'
WHERE "tps_id" = 5 AND "tps_nome" = 'Reparo de tela mobile' AND ("tps_descricao" IS NULL OR btrim("tps_descricao") = '');

UPDATE "tb_tipo_servico" SET "tps_descricao" = 'Substituição da entrada USB de computadores desktop.'
WHERE "tps_id" = 7 AND "tps_nome" = 'Troca de entrada USB desktop' AND ("tps_descricao" IS NULL OR btrim("tps_descricao") = '');

UPDATE "tb_tipo_servico" SET "tps_descricao" = 'Substituição do teclado de computadores desktop.'
WHERE "tps_id" = 9 AND "tps_nome" = 'Troca de teclado - desktops' AND ("tps_descricao" IS NULL OR btrim("tps_descricao") = '');

-- outros ambientes: qualquer registro restante sem descrição recebe o próprio nome
UPDATE "tb_tipo_servico" SET "tps_descricao" = "tps_nome"
WHERE "tps_descricao" IS NULL OR btrim("tps_descricao") = '';

ALTER TABLE "tb_tipo_servico" ALTER COLUMN "tps_descricao" SET NOT NULL;
ALTER TABLE "tb_tipo_servico" ADD CONSTRAINT "ck_tipo_servico_descricao_preenchida" CHECK (btrim("tps_descricao") <> '');
