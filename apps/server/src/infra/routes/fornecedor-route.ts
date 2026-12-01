import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import {
    criarFornecedorController,
    listarFornecedoresController,
    buscarFornecedorController,
    atualizarFornecedorController,
    excluirFornecedorController,
} from "../../controllers/fornecedor-controller.js";

export const fornecedorRoute = Router();

fornecedorRoute.use(verificarAutenticacao);

fornecedorRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarFornecedoresController);
fornecedorRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarFornecedorController);
fornecedorRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarFornecedorController);
fornecedorRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarFornecedorController);
fornecedorRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirFornecedorController);
