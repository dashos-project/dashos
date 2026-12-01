import { Router, type Request, type Response } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import {
    criarTipoServicoController,
    listarTiposServicoController,
    buscarTipoServicoController,
    atualizarTipoServicoController,
    excluirTipoServicoController,
} from "../../controllers/tipo-servico-controller.js";

export const tipoServicoRoute = Router();

tipoServicoRoute.use(verificarAutenticacao);

tipoServicoRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarTiposServicoController);
tipoServicoRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarTipoServicoController);
tipoServicoRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarTipoServicoController);
tipoServicoRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarTipoServicoController);
tipoServicoRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirTipoServicoController);