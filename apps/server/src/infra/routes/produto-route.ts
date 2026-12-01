import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import {
    criarProdutoController,
    listarProdutosController,
    buscarProdutoController,
    atualizarProdutoController,
    excluirProdutoController,
    proximoCodigoProdutoController,
    resumoProdutosController,
} from "../../controllers/produto-controller.js";

export const produtoRoute = Router();

produtoRoute.use(verificarAutenticacao);

produtoRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarProdutosController);
// rotas fixas antes de "/:id"
produtoRoute.get("/resumo", verificarAutorizacao(["Admin", "Tecnico"]), resumoProdutosController);
produtoRoute.get("/proximo-codigo", verificarAutorizacao(["Admin", "Tecnico"]), proximoCodigoProdutoController);
produtoRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarProdutoController);
produtoRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarProdutoController);
produtoRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarProdutoController);
produtoRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirProdutoController);
