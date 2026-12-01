import {prisma} from "../../../lib/prisma/prisma.js"
import "dotenv/config.js";
import { loginNaoAutorizadoError } from "../../errors/usuario-errors.js";

interface IUsuarioUseCaseRequest {
    userId: string;
}

interface UsuarioUseCaseResponse {
    usuario: {
        id: string;
        perfilId: number;
        nomeCompleto: string;
        email: string;
        telefone: string | null;
        dtCriacao: Date;
        perfilNome: string;
    }
}

export async function usuarioUseCase({ userId }: IUsuarioUseCaseRequest) : Promise<UsuarioUseCaseResponse> {
    const usuario_existe = await prisma.usuario.findUnique({
        where: {
            id: userId,
        },
        include: {
            perfil: {
                select: {
                    nome: true,
                }
            },
        },
    });

    if (!usuario_existe) {
    throw new loginNaoAutorizadoError();
  }

    return { 
        usuario: {
            id: usuario_existe.id,
            perfilId: usuario_existe.perfilId,
            email: usuario_existe.email,
            nomeCompleto: usuario_existe.nomeCompleto,
            telefone: usuario_existe.telefone,
            dtCriacao: usuario_existe.dtCriacao,
            perfilNome: usuario_existe.perfil.nome,
        }
     };
}
