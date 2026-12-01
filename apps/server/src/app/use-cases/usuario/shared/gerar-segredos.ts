import { randomBytes, randomInt } from "node:crypto";

// senha temporária entregue pelo admin ao novo usuário (12 caracteres url-safe)
export function gerarSenhaTemporaria(): string {
    return randomBytes(9).toString("base64url");
}

// código OTP numérico de 6 dígitos para recuperação de senha
export function gerarCodigoOtp(): string {
    return String(randomInt(0, 1_000_000)).padStart(6, "0");
}
