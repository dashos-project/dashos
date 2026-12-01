import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import { registrarMovimentacaoController } from "../../controllers/movimentacao-estoque/registrar-movimentacao-controller.js";
import { listarMovimentacoesController } from "../../controllers/movimentacao-estoque/listar-movimentacoes-controller.js";
import { buscarMovimentacaoController } from "../../controllers/movimentacao-estoque/buscar-movimentacao-controller.js";
import { listarTiposMovimentacaoController } from "../../controllers/movimentacao-estoque/listar-tipos-movimentacao-controller.js";

export const movimentacaoEstoqueRoute = Router();

movimentacaoEstoqueRoute.use(verificarAutenticacao);

// movimentações são imutáveis: não há PATCH/DELETE (correção = lançamento no sentido oposto)
movimentacaoEstoqueRoute.get("/tipos", verificarAutorizacao(["Admin", "Tecnico"]), listarTiposMovimentacaoController);
movimentacaoEstoqueRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarMovimentacoesController);
movimentacaoEstoqueRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarMovimentacaoController);
movimentacaoEstoqueRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), registrarMovimentacaoController);
