import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";
import {
    buscarDespesaController,
    criarDespesaController,
    excluirDespesaController,
    listarDespesasController,
    atualizarDespesaController,
} from "../../controllers/despesa-controller.js";

export const despesaRoute = Router();

despesaRoute.use(verificarAutenticacao);

despesaRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarDespesasController);
despesaRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarDespesaController);
despesaRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarDespesaController);
despesaRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarDespesaController);
despesaRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirDespesaController);
