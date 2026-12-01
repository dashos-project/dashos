import { Router } from "express";
import { verificarAutenticacao } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

import {
    criarPecaController,
    listarPecasController,
    buscarPecaController,
    atualizarPecaController,
    excluirPecaController,
    proximoCodigoPecaController,
    resumoPecasController,
} from "../../controllers/peca-controller.js";

export const pecaRoute = Router();

pecaRoute.use(verificarAutenticacao);

pecaRoute.get("/", verificarAutorizacao(["Admin", "Tecnico"]), listarPecasController);
// rotas fixas antes de "/:id"
pecaRoute.get("/resumo", verificarAutorizacao(["Admin", "Tecnico"]), resumoPecasController);
pecaRoute.get("/proximo-codigo", verificarAutorizacao(["Admin", "Tecnico"]), proximoCodigoPecaController);
pecaRoute.get("/:id", verificarAutorizacao(["Admin", "Tecnico"]), buscarPecaController);
pecaRoute.post("/", verificarAutorizacao(["Admin", "Tecnico"]), criarPecaController);
pecaRoute.patch("/:id", verificarAutorizacao(["Admin", "Tecnico"]), atualizarPecaController);
pecaRoute.delete("/:id", verificarAutorizacao(["Admin", "Tecnico"]), excluirPecaController);
