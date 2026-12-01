import { env } from "../env/env.js";

const RESEND_URL = "https://api.resend.com/emails";
const TIMEOUT_MS = 10_000;

interface IEnviarEmailRequest {
    para: string;
    assunto: string;
    html: string;
    texto: string;
}

export function emailConfigurado(): boolean {
    return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

// envia pela API REST do Resend. Sem RESEND_API_KEY/EMAIL_FROM, fora de produção o conteúdo vai para o
// console (permite testar os fluxos localmente); em produção apenas avisa. Lança erro se o Resend recusar.
export async function enviarEmail({ para, assunto, html, texto }: IEnviarEmailRequest): Promise<void> {
    if (!emailConfigurado()) {
        if (env.NODE_ENV === "production") {
            console.warn(`Provedor de e-mail não configurado; "${assunto}" para ${para} não enviado.`);
        } else {
            console.info(`[e-mail] ${para} | ${assunto}\n${texto}`);
        }
        return;
    }

    const resposta = await fetch(RESEND_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: env.EMAIL_FROM, to: [para], subject: assunto, html, text: texto }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!resposta.ok) {
        throw new Error(`Resend recusou o e-mail (${resposta.status}): ${await resposta.text()}`);
    }
}

export function escaparHtml(valor: string): string {
    return valor
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
