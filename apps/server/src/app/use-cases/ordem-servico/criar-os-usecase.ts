import { Prisma } from "../../../lib/prisma/generated/prisma/client.js";
import { prisma } from "../../../lib/prisma/prisma.js";
import { CodigoOsEmUsoError } from "../../errors/ordem-servico-errors.js";
import { receberPagamentosDaOs } from "../venda/shared/venda-da-os.js";
import { carregarContexto } from "./shared/carregar-contexto.js";
import { montarDetalheOs } from "./shared/montar-detalhe-os.js";
import { reservarCodigoOs } from "./shared/numerar-os.js";
import { prepararCriacaoOs, type IDadosCriacaoOs } from "./shared/preparar-criacao-os.js";
import { registrarHistorico } from "./shared/registrar-historico.js";

interface ICriarOsRequest extends IDadosCriacaoOs {
    usuarioId: string;
}

// confirmação de "Criar OS". Tudo em UMA transação: numeração, OS, itens de serviço, totais, histórico e,
// quando informado, o sinal (venda da OS + pagamentos).
// se qualquer passo falhar nada é gravado (inclusive o contador de numeração).
export async function criarOsUseCase({ usuarioId, codigo, ...dados }: ICriarOsRequest) {
    const id = await prisma.$transaction(async (tx) => {
        const preparado = await prepararCriacaoOs(tx, dados);
        const reservado = await reservarCodigoOs(tx, codigo);

        const os = await tx.ordemServico.create({
            data: {
                usuarioId,
                tecnicoId: preparado.tecnico?.id ?? null,
                clienteId: preparado.cliente.id,
                equipamentoId: preparado.equipamento.id,
                tipoOsId: preparado.tipoOs.id,
                statusOsId: preparado.statusInicial.id,
                numero: reservado.numero,
                codigo: reservado.codigo,
                problema: dados.problema,
                observacoes: dados.observacoes ?? null,
                acessorios: dados.acessorios ?? null,
                prazoAcordado: dados.prazoAcordado ?? null,
                valorServicos: preparado.valorServicos,
                valorPecas: 0,
                valorTotal: preparado.valorServicos,
                situacaoOrcamento: preparado.exigeOrcamento ? "pendente" : null,
                itensServicoOs: {
                    create: preparado.servicos.map((s) => ({
                        tipoServicoId: s.tipoServicoId,
                        descricao: s.descricao,
                        valorUni: s.valorUni,
                        quantidade: s.quantidade,
                        valorTotal: s.valorTotal,
                    })),
                },
            },
            select: { id: true },
        });

        await registrarHistorico(tx, {
            osId: os.id,
            statusOsId: preparado.statusInicial.id,
            usuarioId,
            evento: "criacao",
            observacao: `${reservado.codigo} criada (${preparado.tipoOs.nome}).`,
        });

        // sinal: na MESMA transação a venda da OS é criada e o recebimento gravado; se falhar, nada é gravado
        if (dados.entrada) {
            const contexto = await carregarContexto(tx, os.id, true);
            await receberPagamentosDaOs(tx, { contexto, usuarioId, ...dados.entrada });
        }
        return os.id;
    }, { timeout: 20_000, maxWait: 10_000 }).catch((error: unknown) => {
        // última garantia de unicidade (uq_os_codigo / uq_os_numero), caso outro processo grave o mesmo código
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" && codigo !== undefined) {
            throw new CodigoOsEmUsoError(codigo);
        }
        throw error;
    });

    return montarDetalheOs(id);
}
