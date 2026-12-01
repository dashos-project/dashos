import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";
import { listarFormasPagamentoController } from "../../controllers/forma-pagamento-controller.js";

export const formaPagamentoRoute = Router();

formaPagamentoRoute.use(verificarAutenticacao);

formaPagamentoRoute.get(
    "/",
    verificarAutorizacao(["Admin", "Tecnico"]),
    listarFormasPagamentoController,
);
