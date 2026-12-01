import { Prisma } from "../prisma/generated/prisma/client.js";

export type ValorDecimal = string | number | Prisma.Decimal;

export function decimal(valor: ValorDecimal): Prisma.Decimal {
    return new Prisma.Decimal(valor);
}

/** Converte em Decimal(12,2), arredondando em 2 casas. */
export function dinheiro(valor: ValorDecimal): Prisma.Decimal {
    return new Prisma.Decimal(valor).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}
