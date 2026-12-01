import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";
import { PERFIS_PAGAMENTO } from "../../app/use-cases/venda/shared/registrar-pagamento.js";

import { revisarOsController } from "../../controllers/ordem-servico/revisar-os-controller.js";
import { criarOsController } from "../../controllers/ordem-servico/criar-os-controller.js";
import { listarOsController } from "../../controllers/ordem-servico/listar-os-controller.js";
import { proximoCodigoOsController } from "../../controllers/ordem-servico/proximo-codigo-os-controller.js";
import { buscarOsController } from "../../controllers/ordem-servico/buscar-os-controller.js";
import { imprimirOsController } from "../../controllers/ordem-servico/imprimir-os-controller.js";
import { atualizarDiagnosticoController } from "../../controllers/ordem-servico/atualizar-diagnostico-controller.js";
import { atualizarPrazoController } from "../../controllers/ordem-servico/atualizar-prazo-controller.js";
import { atualizarOsController } from "../../controllers/ordem-servico/atualizar-os-controller.js";
import { adicionarServicoController } from "../../controllers/ordem-servico/adicionar-servico-controller.js";
import { atualizarServicoController } from "../../controllers/ordem-servico/atualizar-servico-controller.js";
import { removerServicoController } from "../../controllers/ordem-servico/remover-servico-controller.js";
import { adicionarPecaController } from "../../controllers/ordem-servico/adicionar-peca-controller.js";
import { removerPecaController } from "../../controllers/ordem-servico/remover-peca-controller.js";
import { associarTecnicoController } from "../../controllers/ordem-servico/associar-tecnico-controller.js";
import { iniciarDiagnosticoController } from "../../controllers/ordem-servico/iniciar-diagnostico-controller.js";
import { iniciarExecucaoController } from "../../controllers/ordem-servico/iniciar-execucao-controller.js";
import { enviarPropostaController } from "../../controllers/ordem-servico/enviar-proposta-controller.js";
import { aprovarOrcamentoController } from "../../controllers/ordem-servico/aprovar-orcamento-controller.js";
import { recusarOrcamentoController } from "../../controllers/ordem-servico/recusar-orcamento-controller.js";
import { iniciarManutencaoController } from "../../controllers/ordem-servico/iniciar-manutencao-controller.js";
import { marcarProntoController } from "../../controllers/ordem-servico/marcar-pronto-controller.js";
import { registrarPagamentoController } from "../../controllers/ordem-servico/registrar-pagamento-controller.js";
import { confirmarPagamentoController } from "../../controllers/ordem-servico/confirmar-pagamento-controller.js";
import { entregarOsController } from "../../controllers/ordem-servico/entregar-os-controller.js";
import { cancelarOsController } from "../../controllers/ordem-servico/cancelar-os-controller.js";
import { avaliarViabilidadeController } from "../../controllers/ordem-servico/avaliar-viabilidade-controller.js";
import { manterPropostaAnteriorController } from "../../controllers/ordem-servico/manter-proposta-anterior-controller.js";
import { registrarReembolsoController } from "../../controllers/ordem-servico/registrar-reembolso-controller.js";

export const ordemServicoRoute = Router();

ordemServicoRoute.use(verificarAutenticacao);

// criação (revisão não grava; POST / confirma e persiste)
ordemServicoRoute.post("/revisao", verificarAutorizacao(["Admin", "Tecnico"]), revisarOsController);
ordemServicoRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarOsController);

// consulta
ordemServicoRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarOsController);
ordemServicoRoute.get("/proximo-codigo", verificarAutorizacao(["Admin", "Tecnico"]), proximoCodigoOsController);
ordemServicoRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarOsController);
ordemServicoRoute.get("/:id/impressao", verificarAutorizacao(["Admin", "Tecnico"]), imprimirOsController);

// diagnóstico, serviços e peças
ordemServicoRoute.patch("/:id/diagnostico", verificarAutorizacao(["Admin", "Tecnico"]), atualizarDiagnosticoController);
ordemServicoRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarOsController);
ordemServicoRoute.patch("/:id/prazo", verificarAutorizacao(["Admin", "Tecnico"]), atualizarPrazoController);
ordemServicoRoute.post("/:id/servicos", verificarAutorizacao(["Admin", "Tecnico"]), adicionarServicoController);
ordemServicoRoute.patch("/:id/servicos/:itemId", verificarAutorizacao(["Admin", "Tecnico"]), atualizarServicoController);
ordemServicoRoute.delete("/:id/servicos/:itemId", verificarAutorizacao(["Admin", "Tecnico"]), removerServicoController);
ordemServicoRoute.post("/:id/pecas", verificarAutorizacao(["Admin", "Tecnico"]), adicionarPecaController);
ordemServicoRoute.delete("/:id/pecas/:linhaId", verificarAutorizacao(["Admin", "Tecnico"]), removerPecaController);

// fluxo de status e ações
ordemServicoRoute.post("/:id/tecnico", verificarAutorizacao(["Admin", "Tecnico"]), associarTecnicoController);
ordemServicoRoute.post("/:id/iniciar-diagnostico", verificarAutorizacao(["Admin", "Tecnico"]), iniciarDiagnosticoController);
ordemServicoRoute.post("/:id/iniciar-execucao", verificarAutorizacao(["Admin", "Tecnico"]), iniciarExecucaoController);
ordemServicoRoute.post("/:id/enviar-proposta", verificarAutorizacao(["Admin", "Tecnico"]), enviarPropostaController);
ordemServicoRoute.post("/:id/aprovar-orcamento", verificarAutorizacao(["Admin", "Tecnico"]), aprovarOrcamentoController);
ordemServicoRoute.post("/:id/recusar-orcamento", verificarAutorizacao(["Admin", "Tecnico"]), recusarOrcamentoController);
ordemServicoRoute.post("/:id/iniciar-manutencao", verificarAutorizacao(["Admin", "Tecnico"]), iniciarManutencaoController);
ordemServicoRoute.post("/:id/marcar-pronto", verificarAutorizacao(["Admin", "Tecnico"]), marcarProntoController);
ordemServicoRoute.post("/:id/pagamentos", verificarAutorizacao(PERFIS_PAGAMENTO), registrarPagamentoController);
ordemServicoRoute.post("/:id/confirmar-pagamento", verificarAutorizacao(PERFIS_PAGAMENTO), confirmarPagamentoController);
ordemServicoRoute.post("/:id/entregar", verificarAutorizacao(["Admin", "Tecnico"]), entregarOsController);
ordemServicoRoute.post("/:id/cancelar", verificarAutorizacao(["Admin", "Tecnico"]), cancelarOsController);

// reaprovação de alterações do escopo e decisões após a recusa do cliente
ordemServicoRoute.post("/:id/viabilidade-tecnica", verificarAutorizacao(["Admin", "Tecnico"]), avaliarViabilidadeController);
ordemServicoRoute.post("/:id/manter-proposta-anterior", verificarAutorizacao(["Admin"]), manterPropostaAnteriorController);
ordemServicoRoute.post("/:id/reembolsos", verificarAutorizacao(["Admin"]), registrarReembolsoController);
