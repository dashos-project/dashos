import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import {
    criarClienteController,
    listarClientesController,
    buscarClienteController,
    atualizarClienteController,
    excluirClienteController,
} from "../../controllers/cliente-controller.js";

export const clienteRoute = Router();

clienteRoute.use(verificarAutenticacao);

clienteRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarClientesController);
clienteRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarClienteController);
clienteRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarClienteController);
clienteRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarClienteController);
clienteRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirClienteController);
