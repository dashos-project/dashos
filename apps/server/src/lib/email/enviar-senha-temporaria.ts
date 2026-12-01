import { enviarEmail, escaparHtml } from "./enviar-email.js";

export async function enviarSenhaTemporaria(email: string, nome: string, senhaTemporaria: string): Promise<void> {
    await enviarEmail({
        para: email,
        assunto: "Seu acesso ao DashOS",
        texto: [
            `Olá, ${nome}! Sua conta no DashOS foi criada.`,
            `Login: ${email}`,
            `Senha temporária: ${senhaTemporaria}`,
            "Você deverá trocar a senha no primeiro acesso.",
        ].join("\n"),
        html: `
            <p>Olá, ${escaparHtml(nome)}! Sua conta no DashOS foi criada.</p>
            <p>Login: <strong>${escaparHtml(email)}</strong><br>
            Senha temporária: <strong>${escaparHtml(senhaTemporaria)}</strong></p>
            <p>Você deverá trocar a senha no primeiro acesso.</p>
        `,
    });
}
