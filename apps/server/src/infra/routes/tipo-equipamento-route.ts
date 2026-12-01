import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";
import {
    criarTipoEquipamentoController,
    listarTiposEquipamentoController,
} from "../../controllers/tipo-equipamento-controller.js";

export const tipoEquipamentoRoute = Router();

tipoEquipamentoRoute.use(verificarAutenticacao);

tipoEquipamentoRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarTiposEquipamentoController);
tipoEquipamentoRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarTipoEquipamentoController);
