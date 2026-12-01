import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import {
    criarEquipamentoController,
    listarEquipamentosController,
    buscarEquipamentoController,
    atualizarEquipamentoController,
    excluirEquipamentoController,
    proximaEtiquetaController,
} from "../../controllers/equipamento-controller.js";

export const equipamentoRoute = Router();

equipamentoRoute.use(verificarAutenticacao);

equipamentoRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarEquipamentosController);
equipamentoRoute.get("/proxima-etiqueta", verificarAutorizacao(["Admin", "Tecnico"]), proximaEtiquetaController);
equipamentoRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarEquipamentoController);
equipamentoRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarEquipamentoController);
equipamentoRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarEquipamentoController);
equipamentoRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirEquipamentoController);