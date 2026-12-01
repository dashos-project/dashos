import type { Prisma } from "../../../../lib/prisma/generated/prisma/client.js";
import { dinheiro } from "../../../../lib/utils/dinheiro.js";
import {
    EntradaExcedeTotalError,
    EquipamentoComOsAbertaError,
    PagamentoAntecipadoOrcamentoError,
    ServicoDuplicadoError,
    ServicosObrigatoriosError,
    TipoOsNaoEncontradoError,
    TipoServicoInativoError,
    ValorServicoNaoInformadoError,
} from "../../../errors/ordem-servico-errors.js";
import { TipoServicoNaoEncontradoError } from "../../../errors/tipo-servico-errors.js";
import type { IDadosPagamento } from "../../venda/shared/registrar-pagamento.js";
import { statusDaEtapa, statusDoTipo, tipoExigeOrcamento } from "./carregar-contexto.js";
import { etapaDoNome, etapaEncerrada } from "./fluxo-status.js";
import { validarClienteEEquipamento, validarPrazoFuturo, validarTecnico } from "./validacoes.js";

export interface IServicoEntrada {
    tipoServicoId: number;
    descricao?: string | null | undefined;
    valorUni?: number | undefined;     // se omitido, usa o preço base do tipo de serviço
    quantidade: number;
}

export interface IDadosCriacaoOs {
    codigo?: string | undefined; // código da OS informado manualmente
    clienteId: string;
    equipamentoId: string;
    tipoOsId: number;
    acessorios?: string | null | undefined;
    problema: string;
    observacoes?: string | null | undefined;
    prazoAcordado?: Date | null | undefined;
    tecnicoId?: string | null | undefined;
    servicos: IServicoEntrada[];
    entrada?: IDadosPagamento | undefined; // sinal opcional (só OS sem orçamento)
}

// validação e montagem ÚNICAS usadas tanto pela revisão (sem gravar) quanto pela criação definitiva:
// o que o usuário revisa é exatamente o que será persistido
export async function prepararCriacaoOs(tx: Prisma.TransactionClient, dados: IDadosCriacaoOs) {
    const tipoOs = await tx.tipoOs.findUnique({ where: { id: dados.tipoOsId } });
    if (!tipoOs) throw new TipoOsNaoEncontradoError();

    const statuses = await statusDoTipo(tx, tipoOs.id);
    const statusInicial = statusDaEtapa(statuses, "aberta");
    const exigeOrcamento = tipoExigeOrcamento(statuses);

    if (!exigeOrcamento && dados.servicos.length === 0) throw new ServicosObrigatoriosError();

    const { cliente, equipamento } = await validarClienteEEquipamento(tx, dados.clienteId, dados.equipamentoId);

    const osDoEquipamento = await tx.ordemServico.findMany({
        where: { equipamentoId: equipamento.id, dataCancelamento: null },
        include: { statusOs: true },
    });
    const emAndamento = osDoEquipamento.some((o) => {
        const etapa = etapaDoNome(o.statusOs.nome);
        return !(etapa && etapaEncerrada(etapa)) && !o.statusOs.terminal;
    });
    if (emAndamento) throw new EquipamentoComOsAbertaError();

    validarPrazoFuturo(dados.prazoAcordado);
    const tecnico = dados.tecnicoId ? await validarTecnico(tx, dados.tecnicoId) : null;

    const idsServicos = dados.servicos.map((s) => s.tipoServicoId);
    if (new Set(idsServicos).size !== idsServicos.length) throw new ServicoDuplicadoError();

    const servicos: {
        tipoServicoId: number;
        nome: string;
        descricao: string | null;
        valorUni: Prisma.Decimal;
        quantidade: number;
        valorTotal: Prisma.Decimal;
    }[] = [];
    for (const entrada of dados.servicos) {
        const tipoServico = await tx.tipoServico.findUnique({ where: { id: entrada.tipoServicoId } });
        if (!tipoServico) throw new TipoServicoNaoEncontradoError();
        if (!tipoServico.ativo) throw new TipoServicoInativoError(tipoServico.nome);

        const base = entrada.valorUni ?? (tipoServico.precoBase !== null ? tipoServico.precoBase.toString() : undefined);
        if (base === undefined) throw new ValorServicoNaoInformadoError(tipoServico.nome);

        const valorUni = dinheiro(base);
        servicos.push({
            tipoServicoId: tipoServico.id,
            nome: tipoServico.nome,
            descricao: entrada.descricao ?? null,
            valorUni,
            quantidade: entrada.quantidade,
            valorTotal: dinheiro(valorUni.times(entrada.quantidade)),
        });
    }
    const valorServicos = dinheiro(servicos.reduce((soma, s) => soma.plus(s.valorTotal), dinheiro(0)));

    // o sinal é revalidado linha a linha na gravação; aqui só o que a revisão já consegue recusar
    if (dados.entrada) {
        if (exigeOrcamento) throw new PagamentoAntecipadoOrcamentoError();
        const totalEntrada = dinheiro(dados.entrada.pagamentos.reduce((soma, p) => soma.plus(dinheiro(p.valor)), dinheiro(0)));
        if (totalEntrada.gt(valorServicos)) throw new EntradaExcedeTotalError(valorServicos.toFixed(2));
    }

    return { tipoOs, statusInicial, exigeOrcamento, cliente, equipamento, tecnico, servicos, valorServicos };
}
