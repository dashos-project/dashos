-- Fluxo financeiro da OS: parcelamento por forma de pagamento e idempotência dos recebimentos.

ALTER TABLE tb_forma_pagamento
    ADD COLUMN fpg_permite_parcelamento BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN fpg_max_parcelas INTEGER NOT NULL DEFAULT 1;

ALTER TABLE tb_forma_pagamento
    ADD CONSTRAINT ck_forma_pag_max_parcelas CHECK (fpg_max_parcelas BETWEEN 1 AND 48);

-- formas de cartão de crédito já cadastradas passam a aceitar parcelamento (até 12x; ajustável por forma)
UPDATE tb_forma_pagamento
   SET fpg_permite_parcelamento = TRUE, fpg_max_parcelas = 12
 WHERE translate(lower(fpg_nome), 'áàâãéêíóôõúç', 'aaaaeeiooouc') LIKE '%credito%';

ALTER TABLE tb_pagamento ADD COLUMN pag_chave_idempotencia VARCHAR(64);

CREATE INDEX idx_pagamento_chave ON tb_pagamento (tb_venda_ven_id, pag_chave_idempotencia);
