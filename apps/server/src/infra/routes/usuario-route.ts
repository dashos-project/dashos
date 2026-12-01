import { Router, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { signUpController } from "../../controllers/usuario/sign-up-controller.js";
import { signInController } from "../../controllers/usuario/sign-in-controller.js";
import { usuarioController } from "../../controllers/usuario/usuario-controller.js";
import { trocarSenhaController } from "../../controllers/usuario/trocar-senha-controller.js";
import { logoutController } from "../../controllers/usuario/logout-controller.js";
import { solicitarRecuperacaoSenhaController } from "../../controllers/usuario/solicitar-recuperacao-senha-controller.js";
import { redefinirSenhaController } from "../../controllers/usuario/redefinir-senha-controller.js";
import { listarUsuariosController } from "../../controllers/usuario/listar-usuarios-controller.js";
import { buscarUsuarioController } from "../../controllers/usuario/buscar-usuario-controller.js";
import { removerUsuarioController } from "../../controllers/usuario/remover-usuario-controller.js";
import { atualizarUsuarioController } from "../../controllers/usuario/atualizar-usuario-controller.js";
import { verificarAutenticacao, verificarAutenticacaoTrocaSenha } from "../middlewares/verificarAutenticacao.js";
import { verificarAutorizacao } from "../middlewares/verificarAutorizacao.js";

export const mainRoute = Router();

// limita tentativas de login por IP
const limiteSignIn = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Muitas tentativas de login. Tente novamente mais tarde." },
});

// limita pedidos de código e tentativas de redefinição por IP, somados (o código tem só 6 dígitos)
const limiteRecuperacaoSenha = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Muitas tentativas. Tente novamente mais tarde." },
});

mainRoute.post("/sign-up", verificarAutenticacao, verificarAutorizacao(["Admin"]), signUpController);
mainRoute.post("/sign-in", limiteSignIn, signInController);
mainRoute.get("/usuario", verificarAutenticacao, verificarAutorizacao(["Admin", "Tecnico"]), usuarioController);

// gestão de usuários (somente Admin)
mainRoute.get("/usuarios", verificarAutenticacao, verificarAutorizacao(["Admin"]), listarUsuariosController);
mainRoute.get("/usuarios/:id", verificarAutenticacao, verificarAutorizacao(["Admin"]), buscarUsuarioController);
mainRoute.patch("/usuarios/:id", verificarAutenticacao, verificarAutorizacao(["Admin"]), atualizarUsuarioController);
mainRoute.delete("/usuarios/:id",verificarAutenticacao, verificarAutorizacao(["Admin"]), removerUsuarioController);

// aceitam o token restrito do primeiro acesso (senha temporária)
mainRoute.patch("/usuario/senha", verificarAutenticacaoTrocaSenha, trocarSenhaController);
mainRoute.post("/logout", verificarAutenticacaoTrocaSenha, logoutController);

// recuperação de senha por código OTP (rotas públicas)
mainRoute.post("/senha/esqueci", limiteRecuperacaoSenha, solicitarRecuperacaoSenhaController);
mainRoute.post("/senha/redefinir", limiteRecuperacaoSenha, redefinirSenhaController);
