import type { Prisma, Venda } from "../../../../lib/prisma/generated/prisma/client.js";
import {
    VendaComPagamentoError,
    VendaDaOsError,
    VendaEncerradaError,
    VendaNaoEncontradaError,
} from "../../../errors/venda-errors.js";

// carrega a venda; `bloquear` faz SELECT ... FOR UPDATE para serializar operações concorrentes
export async function carregarVenda(tx: Prisma.TransactionClient, id: string, bloquear = false): Promise<Venda> {
    if (bloquear) {
        await tx.$queryRaw`SELECT 1 FROM tb_venda WHERE ven_id = ${id}::uuid FOR UPDATE`;
    }
    const venda = await tx.venda.findUnique({ where: { id } });
    if (!venda) throw new VendaNaoEncontradaError();
    return venda;
}

// finalizada/cancelada não aceitam operações
export function garantirVendaAberta(venda: Venda) {
    if (venda.status !== "aberta") throw new VendaEncerradaError(venda.status);
}

// venda tipo "O" é criada e mantida pela OS (valor = valor devido da OS); não é editada por aqui
export function garantirVendaAvulsa(venda: Venda) {
    if (venda.tipo !== "A" || venda.osId !== null) throw new VendaDaOsError();
}

// produtos e desconto só mudam antes do primeiro pagamento (evita total menor que o já recebido)
export async function garantirSemPagamentos(tx: Prisma.TransactionClient, vendaId: string) {
    const pagamentos = await tx.pagamento.count({ where: { vendaId } });
    if (pagamentos > 0) throw new VendaComPagamentoError();
}
