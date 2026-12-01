import type { IConflitoDeCampo } from "./conflito-de-campo.js";

export class EquipamentoNaoEncontradoError extends Error {
    constructor() {
        super("Equipamento não encontrado.");
    }
}

export class EquipamentoSerieImeiJaExisteError extends Error {
    constructor() {
        super("Já existe um equipamento com este número de série/IMEI.");
    }
}

export class EquipamentoEmUsoError extends Error {
    constructor() {
        super("Este equipamento já foi usado em ordens de serviço. Desative-o em vez de excluir.");
    }
}

export class TipoEquipamentoNaoEncontradoError extends Error {
    constructor() {
        super("Tipo de equipamento não encontrado.");
    }
}

export class TipoEquipamentoJaExisteError extends Error {
    constructor() {
        super("Já existe um tipo de equipamento com esta descrição.");
    }
}

export class EtiquetaEquipamentoEmUsoError extends Error implements IConflitoDeCampo {
    readonly campo = "codigoEtiqueta";

    constructor(codigo: string) {
        super(`A etiqueta ${codigo} já está em uso por outro equipamento. Informe outra etiqueta ou use a sugerida.`);
    }
}
