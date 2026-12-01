import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";
import { PERFIS_PAGAMENTO } from "../../app/use-cases/venda/shared/registrar-pagamento.js";

import { criarVendaController } from "../../controllers/venda/criar-venda-controller.js";
import { listarVendasController } from "../../controllers/venda/listar-vendas-controller.js";
import { buscarVendaController } from "../../controllers/venda/buscar-venda-controller.js";
import { adicionarProdutoController } from "../../controllers/venda/adicionar-produto-controller.js";
import { removerProdutoController } from "../../controllers/venda/remover-produto-controller.js";
import { aplicarDescontoController } from "../../controllers/venda/aplicar-desconto-controller.js";
import { registrarPagamentoVendaController } from "../../controllers/venda/registrar-pagamento-controller.js";
import { cancelarVendaController } from "../../controllers/venda/cancelar-venda-controller.js";

export const vendaRoute = Router();

vendaRoute.use(verificarAutenticacao);

// criação e consulta (a venda de uma OS é aberta pela própria OS: no primeiro pagamento ou ao marcar como pronta)
vendaRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarVendaController);
vendaRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarVendasController);
vendaRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarVendaController);

// produtos e desconto (venda aberta e sem pagamentos; venda de OS só com a OS na etapa Pagamento)
vendaRoute.post("/:id/produtos", verificarAutorizacao(["Admin", "Tecnico"]), adicionarProdutoController);
vendaRoute.delete("/:id/produtos/:linhaId", verificarAutorizacao(["Admin", "Tecnico"]), removerProdutoController);
vendaRoute.patch("/:id/desconto", verificarAutorizacao(["Admin", "Tecnico"]), aplicarDescontoController);

// pagamento (avulsa e de OS) e cancelamento (somente avulsa; a venda de OS é cancelada com a OS)
vendaRoute.post("/:id/pagamentos", verificarAutorizacao(PERFIS_PAGAMENTO), registrarPagamentoVendaController);
vendaRoute.post("/:id/cancelar", verificarAutorizacao(["Admin", "Tecnico"]), cancelarVendaController);
