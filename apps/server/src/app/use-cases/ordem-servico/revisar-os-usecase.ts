import { prisma } from "../../../lib/prisma/prisma.js";
import { garantirCodigoOsDisponivel, sugerirNumeroOs } from "./shared/numerar-os.js";
import { prepararCriacaoOs, type IDadosCriacaoOs } from "./shared/preparar-criacao-os.js";

// tela de revisão antes de "Criar OS": valida tudo como a criação definitiva, mas NÃO grava nada.
// retorna os blocos Cliente / Serviços / Equipamento com os totais calculados no servidor.
export async function revisarOsUseCase({ codigo, ...dados }: IDadosCriacaoOs) {
    const preparado = await prepararCriacaoOs(prisma, dados);
    if (codigo !== undefined) await garantirCodigoOsDisponivel(prisma, codigo);

    return {
        codigo: codigo ?? (await sugerirNumeroOs(prisma)).codigo,
        cliente: {
            nome: preparado.cliente.nome,
            telefone: preparado.cliente.tel1,
            cpfCnpj: preparado.cliente.cpfCnpj,
            email: preparado.cliente.email,
        },
        servicos: {
            modalidade: {
                tipoOsId: preparado.tipoOs.id,
                nome: preparado.tipoOs.nome,
                exigeOrcamento: preparado.exigeOrcamento,
            },
            prazo: dados.prazoAcordado ?? null,
            tecnico: preparado.tecnico ? { id: preparado.tecnico.id, nome: preparado.tecnico.nomeCompleto } : null,
            lista: preparado.servicos.map((s) => ({
                tipoServicoId: s.tipoServicoId,
                nome: s.nome,
                descricao: s.descricao,
                valorUni: s.valorUni,
                quantidade: s.quantidade,
                valorTotal: s.valorTotal,
            })),
            valorTotal: preparado.valorServicos,
        },
        equipamento: {
            id: preparado.equipamento.id,
            tipo: preparado.equipamento.tipoEquipamento.descricao,
            modelo: preparado.equipamento.modelo,
            imei: preparado.equipamento.serieImei,
            acessorios: dados.acessorios ?? null,
            defeitoRelatado: dados.problema,
        },
        observacoesInternas: dados.observacoes ?? null,
        statusInicial: preparado.statusInicial.nome,
    };
}
