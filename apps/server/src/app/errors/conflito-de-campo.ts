export const RECURSO_DUPLICADO = "DUPLICATE_RESOURCE";

// Conflito de unicidade ligado a um campo do corpo da requisição. `campo` usa o mesmo nome do campo enviado à API,
// para o cliente apontar o erro no formulário sem interpretar o texto da mensagem.
export interface IConflitoDeCampo {
    readonly campo: string;
    readonly message: string;
}

export function respostaRecursoDuplicado(erro: IConflitoDeCampo) {
    return { code: RECURSO_DUPLICADO, field: erro.campo, message: erro.message };
}
