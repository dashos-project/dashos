export function somenteDigitos(valor: string): string {
    return valor.replace(/\D/g, "");
}

function todosIguais(digitos: string): boolean {
    return /^(\d)\1+$/.test(digitos);
}

function cpfValido(cpf: string): boolean {
    if (cpf.length !== 11 || todosIguais(cpf)) return false;

    for (let posicao = 9; posicao < 11; posicao++) {
        let soma = 0;
        for (let i = 0; i < posicao; i++) {
            soma += Number(cpf[i]) * (posicao + 1 - i);
        }
        const digito = ((soma * 10) % 11) % 10;
        if (digito !== Number(cpf[posicao])) return false;
    }
    return true;
}

function cnpjValido(cnpj: string): boolean {
    if (cnpj.length !== 14 || todosIguais(cnpj)) return false;

    const calcularDigito = (base: string): number => {
        const pesos = base.length === 12
            ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
            : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        const soma = base
            .split("")
            .reduce((acc, d, i) => acc + Number(d) * (pesos[i] ?? 0), 0);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    return (
        calcularDigito(cnpj.slice(0, 12)) === Number(cnpj[12]) &&
        calcularDigito(cnpj.slice(0, 13)) === Number(cnpj[13])
    );
}

/** Recebe só dígitos. Retorna "F" (CPF válido), "J" (CNPJ válido) ou null. */
export function tipoDoDocumento(digitos: string): "F" | "J" | null {
    if (cpfValido(digitos)) return "F";
    if (cnpjValido(digitos)) return "J";
    return null;
}
