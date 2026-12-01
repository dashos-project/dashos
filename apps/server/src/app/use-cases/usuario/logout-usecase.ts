import { prisma } from "../../../lib/prisma/prisma.js";

interface ILogoutRequest {
    userId: string;
}

// revoga os tokens do usuário incrementando a versão: todo JWT emitido antes deixa de ser aceito
// (encerra as sessões em todos os dispositivos)
export async function logoutUseCase({ userId }: ILogoutRequest) {
    await prisma.usuario.update({
        where: { id: userId },
        data: { tokenVersao: { increment: 1 } },
    });
}
