import type { IConflitoDeCampo } from "./conflito-de-campo.js";

// Erros do módulo de Ordens de Serviço.
// Todos herdam de OrdemServicoError, que carrega o HTTP status que o controller deve devolver
// (o módulo tem ~40 erros; assim cada controller não precisa listar um por um).
export class OrdemServicoError extends Error {
    constructor(message: string, public readonly status: number = 422) {
        super(message);
    }
}

// --- 401 ---
export class UsuarioNaoAutenticadoError extends OrdemServicoError {
    constructor() {
        super("Não Autorizado.", 401);
    }
}

// --- 404 ---
export class OrdemServicoNaoEncontradaError extends OrdemServicoError {
    constructor() {
        super("Ordem de serviço não encontrada.", 404);
    }
}

export class TipoOsNaoEncontradoError extends OrdemServicoError {
    constructor() {
        super("Tipo de OS não encontrado.", 404);
    }
}

export class ServicoNaOsNaoEncontradoError extends OrdemServicoError {
    constructor() {
        super("Serviço não encontrado nesta OS.", 404);
    }
}

// --- 409 (estado/conflito) ---
export class OsEncerradaError extends OrdemServicoError {
    constructor() {
        super("Esta OS está encerrada (finalizada ou cancelada) e não aceita novas operações.", 409);
    }
}

export class TransicaoStatusInvalidaError extends OrdemServicoError {
    constructor(de: string, para: string) {
        super(`Transição de status não permitida: "${de}" → "${para}".`, 409);
    }
}

export class ConflitoStatusError extends OrdemServicoError {
    constructor() {
        super("O status da OS foi alterado por outra operação. Recarregue e tente novamente.", 409);
    }
}

export class AcaoNaoPermitidaNoStatusError extends OrdemServicoError {
    constructor(acao: string, statusAtual: string) {
        super(`A ação "${acao}" não é permitida no status "${statusAtual}".`, 409);
    }
}

export class OsNaoEditavelError extends OrdemServicoError {
    constructor(statusAtual: string) {
        super(`Serviços e peças não podem ser alterados no status "${statusAtual}" desta OS.`, 409);
    }
}

export class OsComOrcamentoSemAprovacaoError extends OrdemServicoError {
    constructor() {
        super("OS com orçamento só entra em execução depois da aprovação do orçamento.", 409);
    }
}

export class FluxoSemOrcamentoError extends OrdemServicoError {
    constructor() {
        super("Esta OS é do tipo sem orçamento e não passa por proposta/aprovação.", 409);
    }
}

export class CodigoOsEmUsoError extends OrdemServicoError implements IConflitoDeCampo {
    readonly campo = "codigo";

    constructor(codigo: string) {
        super(`O código ${codigo} já está em uso por outra OS. Informe outro código ou use o sugerido.`, 409);
    }
}

export class PrazoForaDoDiagnosticoError extends OrdemServicoError {
    constructor() {
        super("Na OS sem orçamento o prazo de entrega é alterado pela edição da OS, não pelo diagnóstico.", 409);
    }
}

export class PropostaNaoEnviadaError extends OrdemServicoError {
    constructor() {
        super("A proposta vigente ainda não foi enviada ao cliente. Envie (ou reenvie) a proposta antes de registrar a decisão.", 409);
    }
}

export class ManutencaoNaoIniciadaError extends OrdemServicoError {
    constructor() {
        super("Inicie a manutenção antes de marcar a OS como pronta.", 409);
    }
}

export class ManutencaoJaIniciadaError extends OrdemServicoError {
    constructor() {
        super("A manutenção desta OS já foi iniciada.", 409);
    }
}

export class OsNaoQuitadaError extends OrdemServicoError {
    constructor(saldo: string) {
        super(`A OS ainda possui saldo a pagar (R$ ${saldo}). A entrega só é permitida com a OS quitada.`, 409);
    }
}

export class VendaDaOsEmAbertoError extends OrdemServicoError {
    constructor(codigoVenda: string, saldo: string) {
        super(`A venda da OS (${codigoVenda}) ainda possui saldo a pagar (R$ ${saldo}). A entrega só é permitida com a venda quitada.`, 409);
    }
}

export class EquipamentoComOsAbertaError extends OrdemServicoError {
    constructor() {
        super("Este equipamento já possui uma OS em andamento.", 409);
    }
}

export class ServicoDuplicadoError extends OrdemServicoError {
    constructor() {
        super("Este serviço já está na OS. Ajuste a quantidade/valor do item existente.", 409);
    }
}

export class CancelamentoNaoPermitidoError extends OrdemServicoError {
    constructor(motivo: string) {
        super(`Cancelamento não permitido: ${motivo}`, 409);
    }
}

// O diagnóstico e a proposta só seguem se o saldo físico (estoqueAtual) atende às peças ainda não baixadas da OS.
export class EstoqueInsuficienteOsError extends OrdemServicoError {
    constructor(faltas: { nome: string; necessario: number; disponivel: number }[]) {
        const lista = faltas.map((f) => `${f.nome} (${f.disponivel} de ${f.necessario} un.)`).join(", ");
        super(`Estoque insuficiente para ${lista}. Ajuste as peças da OS.`, 409);
    }
}

// cliente e equipamento só mudam antes de a OS ter proposta enviada, pagamento ou venda vinculada
export class TrocaClienteEquipamentoBloqueadaError extends OrdemServicoError {
    constructor(motivo: string) {
        super(`Não é possível trocar o cliente ou o equipamento: ${motivo}.`, 409);
    }
}

// --- 422 (dados/configuração) ---
export class ClienteInativoError extends OrdemServicoError {
    constructor() {
        super("O cliente está inativo.");
    }
}

export class EquipamentoInativoError extends OrdemServicoError {
    constructor() {
        super("O equipamento está inativo.");
    }
}

export class EquipamentoDeOutroClienteError extends OrdemServicoError {
    constructor() {
        super("O equipamento informado não pertence ao cliente da OS.");
    }
}

export class TipoServicoInativoError extends OrdemServicoError {
    constructor(nome: string) {
        super(`O tipo de serviço "${nome}" está inativo.`);
    }
}

export class ServicosObrigatoriosError extends OrdemServicoError {
    constructor() {
        super("Informe ao menos um serviço para uma OS sem orçamento.");
    }
}

export class ValorServicoNaoInformadoError extends OrdemServicoError {
    constructor(nome: string) {
        super(`Informe o valor do serviço "${nome}" (não há preço base cadastrado).`);
    }
}

export class PrazoInvalidoError extends OrdemServicoError {
    constructor() {
        super("O prazo deve ser uma data futura.");
    }
}

export class TecnicoInvalidoError extends OrdemServicoError {
    constructor() {
        super("Técnico inválido: informe um usuário ativo com perfil Tecnico ou Admin.");
    }
}

export class TecnicoNaoAtribuidoError extends OrdemServicoError {
    constructor() {
        super("Associe um técnico responsável antes de executar esta ação.");
    }
}

export class OrcamentoSemItensError extends OrdemServicoError {
    constructor() {
        super("Para enviar a proposta, a OS precisa ter ao menos um serviço e valor total maior que zero.");
    }
}

export class ClienteSemContatoError extends OrdemServicoError {
    constructor(canal: string) {
        super(`O cliente não possui contato cadastrado para o canal "${canal}".`);
    }
}

export class StatusOsNaoConfiguradoError extends OrdemServicoError {
    constructor(etapa: string) {
        super(`O status "${etapa}" não está cadastrado para este tipo de OS (tb_status_os).`);
    }
}

export class StatusOsDesconhecidoError extends OrdemServicoError {
    constructor(nome: string) {
        super(`O status atual "${nome}" não faz parte do fluxo de OS reconhecido.`);
    }
}

export class AssistenciaNaoConfiguradaError extends OrdemServicoError {
    constructor() {
        super("Os dados da assistência (tb_assistencia) não estão cadastrados; não é possível numerar a OS.");
    }
}

// --- financeiro da OS ---
export class ValorAbaixoDoRecebidoError extends OrdemServicoError {
    constructor(recebido: string) {
        super(`O valor da OS não pode ficar abaixo do valor já recebido (R$ ${recebido}).`, 409);
    }
}

export class PagamentoAntecipadoOrcamentoError extends OrdemServicoError {
    constructor() {
        super("OS com orçamento só recebe pagamentos depois que o orçamento é aprovado.");
    }
}

export class OsSemValorAReceberError extends OrdemServicoError {
    constructor() {
        super("A OS ainda não tem valor a receber.");
    }
}

export class EntradaExcedeTotalError extends OrdemServicoError {
    constructor(total: string) {
        super(`A entrada não pode ser maior que o valor da OS (R$ ${total}).`);
    }
}

// --- reaprovação de alterações (serviços/peças após a definição do escopo) ---
export class AlteracaoItemAprovadoError extends OrdemServicoError {
    constructor() {
        super("Este serviço faz parte do escopo aprovado: para alterá-lo, remova-o e adicione-o com os novos valores.");
    }
}

export class RemocaoJaSolicitadaError extends OrdemServicoError {
    constructor() {
        super("A remoção deste item já está aguardando a aprovação do cliente.", 409);
    }
}

export class SemAlteracoesParaEnviarError extends OrdemServicoError {
    constructor() {
        super("Não há alterações de serviços ou peças para enviar ao cliente.");
    }
}

export class MotivoAlteracaoObrigatorioError extends OrdemServicoError {
    constructor() {
        super("Informe o motivo da alteração da proposta.");
    }
}

export class DecisaoRecusaNaoAutorizadaError extends OrdemServicoError {
    constructor() {
        super("Somente o perfil Admin decide como prosseguir após a recusa do cliente.", 403);
    }
}

export class SemReaprovacaoEmAndamentoError extends OrdemServicoError {
    constructor() {
        super("Esta ação só está disponível quando uma alteração do escopo aprovado aguarda a decisão do cliente.");
    }
}

export class PropostaNaoRecusadaError extends OrdemServicoError {
    constructor() {
        super("Esta ação só está disponível após a recusa da proposta pelo cliente.");
    }
}

export class DecisaoRecusaJaRegistradaError extends OrdemServicoError {
    constructor() {
        super("A decisão sobre a proposta recusada já foi registrada.", 409);
    }
}

export class ViabilidadeNaoAvaliadaError extends OrdemServicoError {
    constructor() {
        super("O técnico precisa informar se o serviço aprovado continua viável sem os itens recusados.");
    }
}

export class ContinuidadeInviavelError extends OrdemServicoError {
    constructor() {
        super("O técnico informou que os itens recusados são indispensáveis: renegocie a proposta ou cancele a OS.");
    }
}

// --- reembolso e cancelamento com pagamentos ---
export class ReembolsoNaoAutorizadoError extends OrdemServicoError {
    constructor() {
        super("Somente o perfil Admin registra reembolsos e conclui cancelamentos com pagamentos.", 403);
    }
}

export class SemValorAReembolsarError extends OrdemServicoError {
    constructor() {
        super("Não há valor a devolver ao cliente nesta OS.");
    }
}

export class ReembolsoExcedeLimiteError extends OrdemServicoError {
    constructor(limite: string) {
        super(`O reembolso não pode ser maior que R$ ${limite}.`);
    }
}

export class FormaReembolsoInvalidaError extends OrdemServicoError {
    constructor() {
        super("Forma de pagamento do reembolso inexistente ou inativa.");
    }
}

export class CreditoADevolverError extends OrdemServicoError {
    constructor(valor: string) {
        super(`Há R$ ${valor} a devolver ao cliente: registre o reembolso antes de prosseguir.`, 409);
    }
}

export class ApuracaoCancelamentoObrigatoriaError extends OrdemServicoError {
    constructor() {
        super("A OS possui pagamentos: informe o valor apurado como devido e a justificativa antes de cancelar.");
    }
}

export class ValorApuradoExcedeRecebidoError extends OrdemServicoError {
    constructor(recebido: string) {
        super(`O valor apurado não pode ser maior que o valor recebido (R$ ${recebido}).`);
    }
}

export class ReembolsoPendenteCancelamentoError extends OrdemServicoError {
    constructor(valor: string) {
        super(`Registre o reembolso de R$ ${valor} ao cliente antes de concluir o cancelamento.`, 409);
    }
}

export class VendaComProdutosCancelamentoError extends OrdemServicoError {
    constructor(codigo: string) {
        super(`A venda ${codigo} possui produtos além da OS: resolva a venda antes de concluir o cancelamento.`, 409);
    }
}
