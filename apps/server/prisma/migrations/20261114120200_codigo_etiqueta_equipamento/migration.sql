-- Etiqueta do equipamento: sequência própria (EQP-000001) e unicidade.
ALTER TABLE "tb_assistencia" ADD COLUMN "ass_prox_numero_etiqueta" INTEGER NOT NULL DEFAULT 1;

-- Etiquetas repetidas: o equipamento mais antigo mantém a etiqueta; os demais recebem o código seguido de "-2", "-3"...
WITH repetidas AS (
    SELECT equ_id,
           equ_codigo_etiqueta,
           row_number() OVER (PARTITION BY equ_codigo_etiqueta ORDER BY equ_dt_cadastro, equ_id) AS ordem
      FROM tb_equipamento
     WHERE equ_codigo_etiqueta IS NOT NULL
)
UPDATE tb_equipamento e
   SET equ_codigo_etiqueta = r.equ_codigo_etiqueta || '-' || r.ordem, equ_dt_atualizacao = now()
  FROM repetidas r
 WHERE e.equ_id = r.equ_id AND r.ordem > 1;

CREATE UNIQUE INDEX "uq_equipamento_codigo_etiqueta" ON "tb_equipamento"("equ_codigo_etiqueta");
