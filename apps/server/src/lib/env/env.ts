import "dotenv/config";
import { z } from "zod";

// valida as variáveis de ambiente na inicialização; falha cedo se faltar algo
const schemaEnv = z.object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL não configurada."),
    JWT_SECRET: z.string().min(32, "JWT_SECRET deve ter ao menos 32 caracteres."),
    SALT_ROUNDS: z.coerce.number().int().min(10).max(15),
    PORT: z.coerce.number().int().positive().default(3333),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // lista separada por vírgula, ex.: "http://localhost:5173,https://app.exemplo.com"
    CORS_ORIGIN: z
        .string()
        .min(1, "CORS_ORIGIN não configurada.")
        .transform((valor) => valor.split(",").map((origem) => origem.trim()).filter(Boolean)),
    // Resend; sem elas os e-mails não são enviados (fora de produção vão para o console)
    RESEND_API_KEY: z.string().optional(),
    // remetente de um domínio verificado no Resend, ex.: "DashOS <nao-responda@exemplo.com>"
    EMAIL_FROM: z
        .string()
        .regex(/^$|^[^@<>\s]+@[^@<>\s]+$|^[^<>]+<[^@<>\s]+@[^@<>\s]+>$/, 'EMAIL_FROM deve ser "email@dominio" ou "Nome <email@dominio>".')
        .optional(),
});

const resultado = schemaEnv.safeParse(process.env);

if (!resultado.success) {
    console.error("Variáveis de ambiente inválidas:", z.flattenError(resultado.error).fieldErrors);
    process.exit(1);
}

export const env = resultado.data;
