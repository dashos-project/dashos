import { prisma } from "../../../../lib/prisma/prisma.js";
import { decimal, dinheiro } from "../../../../lib/utils/dinheiro.js";
import { VendaNaoEncontradaError } from "../../../errors/venda-errors.js";
import { saldoDaVenda } from "./calcular-totais.js";
import { codigoVenda } from "./numerar-venda.js";
import { ehStatusPago } from "./registrar-pagamento.js";

// visão completa da venda (cabeçalho, produtos, pagamentos, totais e ações). Totais vêm do banco.
export async function montarDetalheVenda(id: string) {
    const venda = await prisma.venda.findUnique({
        where: { id },
        include: {
            cliente: { select: { id: true, nome: true, cpfCnpj: true, tel1: true, email: true } },
            usuario: { select: { id: true, nomeCompleto: true } },
            os: { select: { id: true, numero: true, codigo: true } },
            produtosVenda: { include: { produto: { select: { id: true, nome: true, cod: true } } } },
            pagamentos: {
                include: {
                    formaPagamento: { select: { id: true, nome: true } },
                    statusPagamento: { select: { id: true, nome: true } },
                },
                orderBy: { data: "asc" },
            },
            reembolsos: { select: { valor: true } },
        },
    });
    if (!venda) throw new VendaNaoEncontradaError();

    // recebido líquido: pagamentos válidos menos os reembolsos registrados (os pagamentos não são alterados)
    const reembolsado = dinheiro(venda.reembolsos.reduce((soma, r) => soma.plus(r.valor), decimal(0)));
    const pago = dinheiro(
        venda.pagamentos
            .filter((p) => ehStatusPago(p.statusPagamento.nome))
            .reduce((soma, p) => soma.plus(p.valorPago).minus(p.troco), decimal(0))
            .minus(reembolsado),
    );
    const saldo = saldoDaVenda(venda.valorTotal, pago);
    const valorProdutos = dinheiro(venda.produtosVenda.reduce((soma, p) => soma.plus(p.valorTotal), decimal(0)));
    const aberta = venda.status === "aberta";
    const avulsa = venda.tipo === "A" && venda.osId === null;
    const daOs = venda.osId !== null;
    const editavel = aberta && (avulsa || daOs) && venda.pagamentos.length === 0;

    return {
        venda: {
            id: venda.id,
            codigo: codigoVenda(venda.numero),
            numero: venda.numero,
            tipo: venda.tipo,
            status: venda.status,
            data: venda.data,
            observacoes: venda.observacoes,
            dataCancelamento: venda.dataCancelamento,
            motivoCancelamento: venda.motivoCancelamento,
            cliente: venda.cliente,
            vendedor: venda.usuario,
            os: venda.os ? { id: venda.os.id, codigo: venda.os.codigo } : null,
        },
        produtos: venda.produtosVenda.map((p) => ({
            id: p.id,
            produtoId: p.produtoId,
            nome: p.produto.nome,
            cod: p.produto.cod,
            quantidade: p.quantidade,
            valorUnitario: p.valorUni,
            valorTotal: p.valorTotal,
        })),
        pagamentos: venda.pagamentos.map((p) => ({
            id: p.id,
            formaPagamento: p.formaPagamento,
            status: p.statusPagamento,
            valorPago: p.valorPago,
            troco: p.troco,
            parcelas: p.parcelas,
            data: p.data,
        })),
        totais: {
            os: dinheiro(venda.valorSubtotal.minus(valorProdutos)), // valor devido da OS (0 na avulsa)
            produtos: valorProdutos,
            subtotal: venda.valorSubtotal,
            desconto: venda.descontoTotal,
            total: venda.valorTotal,
            pago,
            reembolsado,
            saldo,
        },
        acoes: {
            editavel,
            podeRegistrarPagamento: aberta && saldo.gt(0) && (avulsa ? venda.produtosVenda.length > 0 : daOs),
            podeCancelar: aberta && avulsa && venda.pagamentos.length === 0,
        },
    };
}

export type DetalheVenda = Awaited<ReturnType<typeof montarDetalheVenda>>;
