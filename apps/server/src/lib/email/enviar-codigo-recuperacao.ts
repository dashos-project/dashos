import { enviarEmail } from "./enviar-email.js";

export async function enviarCodigoRecuperacao(email: string, codigo: string, validadeMinutos: number): Promise<void> {
    await enviarEmail({
        para: email,
        assunto: "Código de recuperação de senha",
        texto: [
            `Seu código de recuperação de senha é: ${codigo}`,
            `Ele expira em ${validadeMinutos} minutos.`,
            "Se você não solicitou a recuperação, ignore este e-mail.",
        ].join("\n"),
        html: `
            <p>Seu código de recuperação de senha é:</p>
            <p style="font-size:24px;font-weight:bold;letter-spacing:4px">${codigo}</p>
            <p>Ele expira em ${validadeMinutos} minutos.</p>
            <p>Se você não solicitou a recuperação, ignore este e-mail.</p>
        `,
    });
}
