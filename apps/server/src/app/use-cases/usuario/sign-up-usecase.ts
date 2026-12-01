import {hashSync} from "bcrypt";
import {prisma} from "../../../lib/prisma/prisma.js"
import { env } from "../../../lib/env/env.js";
import { usuarioJaExisteError } from "../../errors/usuario-errors.js";
import { gerarSenhaTemporaria } from "./shared/gerar-segredos.js";
import { emailConfigurado } from "../../../lib/email/enviar-email.js";
import { enviarSenhaTemporaria } from "../../../lib/email/enviar-senha-temporaria.js";

interface ISignUpUseCaseRequest {
    perfilId: number;
    nomeCompleto: string;
    email: string;
    telefone?: string | undefined;
    ativo?: boolean | undefined;
}

interface ISignUpUseCaseResponse {
    usuario: {
        id: string;
        perfilId: number;
        nomeCompleto: string;
        email: string;
        telefone: string | null;
        ativo: boolean;
        dtCriacao: Date;
    },
    senhaTemporaria: string;
    emailEnviado: boolean;
}

// cadastro feito pelo admin: o sistema gera uma senha temporária, envia por e-mail ao usuário e também a
// devolve uma única vez para o admin (caso o e-mail falhe). O usuário é obrigado a trocá-la no primeiro login
export async function signUpUseCase({ perfilId, nomeCompleto, email, telefone, ativo = true }: ISignUpUseCaseRequest) : Promise<ISignUpUseCaseResponse> {
    const userExist = await prisma.usuario.findUnique({
        where: {
            email,
        },
    });

    if (userExist) {
        throw new usuarioJaExisteError();
    }

    const senhaTemporaria = gerarSenhaTemporaria();
    const hashSenha = hashSync(senhaTemporaria, env.SALT_ROUNDS);

    const usuario = await prisma.usuario.create({
        data: {
            perfilId,
            nomeCompleto,
            email,
            senha: hashSenha,
            telefone: telefone ?? null,
            ativo,
            trocarSenha: true,
        },
        select: { id: true, perfilId: true, nomeCompleto: true, email: true, telefone: true, ativo: true, dtCriacao: true },
    })

    // o usuário já foi criado; uma falha no envio não desfaz o cadastro
    let emailEnviado = false;
    try {
        await enviarSenhaTemporaria(usuario.email, usuario.nomeCompleto, senhaTemporaria);
        emailEnviado = emailConfigurado();
    } catch (error) {
        console.error("Falha ao enviar senha temporária:", error);
    }

    return { usuario, senhaTemporaria, emailEnviado };
}