WITH alvo AS (
    SELECT o.ods_id,
           destino.sos_id AS status_destino,
           COALESCE(
               (SELECT h.tb_usuario_usu_id FROM tb_historico_status_os h
                 WHERE h.tb_ordem_servico_ods_id = o.ods_id
                 ORDER BY h.hso_dt_alteracao DESC LIMIT 1),
               o.tb_usuario_usu_id
           ) AS usuario_id
      FROM tb_ordem_servico o
      JOIN tb_status_os atual ON atual.sos_id = o.tb_status_os_sos_id
      JOIN tb_status_os destino ON destino.tb_tipo_os_tos_id = atual.tb_tipo_os_tos_id AND destino.sos_nome = 'Ag. Entrega'
     WHERE atual.sos_nome = 'Pagamento'
       AND o.ods_data_cancelamento IS NULL
       AND o.ods_valor_pago >= CASE
               WHEN o.ods_valor_aprovado IS NOT NULL AND EXISTS (
                   SELECT 1 FROM tb_status_os s
                    WHERE s.tb_tipo_os_tos_id = atual.tb_tipo_os_tos_id AND s.sos_nome = 'Ag. Aprovação')
               THEN o.ods_valor_aprovado
               ELSE o.ods_valor_total
           END
       AND NOT EXISTS (
           SELECT 1 FROM tb_venda v WHERE v.tb_ordem_servico_ods_id = o.ods_id AND v.ven_status = 'aberta')
),
atualizadas AS (
    UPDATE tb_ordem_servico o
       SET tb_status_os_sos_id = alvo.status_destino, ods_dt_atualizacao = now()
      FROM alvo
     WHERE o.ods_id = alvo.ods_id
 RETURNING o.ods_id, alvo.status_destino, alvo.usuario_id
)
INSERT INTO tb_historico_status_os (tb_ordem_servico_ods_id, tb_status_os_sos_id, tb_usuario_usu_id, hso_observacao, hso_evento)
SELECT ods_id, status_destino, usuario_id, 'Pagamento → Ag. Entrega (OS já quitada; ajuste da introdução do status Ag. Entrega).', 'status'
  FROM atualizadas;
