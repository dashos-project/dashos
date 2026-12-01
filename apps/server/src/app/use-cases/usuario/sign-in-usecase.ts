import {compare} from "bcrypt";
import {prisma} from "../../../lib/prisma/prisma.js"
import { loginNaoAutorizadoError } from "../../errors/usuario-errors.js"
import { gerarTokenAcesso } from "./shared/token-acesso.js";

interface ISignInUseCaseRequest {
    email: string;
    senha: string;
}

interface ISignInUseCaseResponse {
    usuario: {
        email: string;
    },
    token: string;
    trocarSenha: boolean; // true: o token só permite trocar a senha (PATCH /usuario/senha)
}

export async function signInUseCase({ email, senha }: ISignInUseCaseRequest) : Promise<ISignInUseCaseResponse> {
    const usuario_existe = await prisma.usuario.findUnique({
        where: {
            email,
        },
        include: {
            perfil: {
                select: {
                    nome: true,
                }
            },
        },
    });

    if (!usuario_existe || !(await compare(senha, usuario_existe.senha))) {
    throw new loginNaoAutorizadoError();
  }

  if (!usuario_existe.ativo) {
    throw new loginNaoAutorizadoError();
  }

    const token = gerarTokenAcesso({
        sub: usuario_existe.id,
        perfilNome: usuario_existe.perfil.nome,
        versao: usuario_existe.tokenVersao,
        escopo: usuario_existe.trocarSenha ? "troca_senha" : "completo",
    });

    return { usuario: {
        email: usuario_existe.email,
    }, token, trocarSenha: usuario_existe.trocarSenha };
}
