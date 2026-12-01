import { prisma } from "../../../lib/prisma/prisma.js";
import { montarDetalheOs } from "./shared/montar-detalhe-os.js";

const TIMEZONE = "America/Sao_Paulo";

function esc(valor: unknown): string {
    return String(valor ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
const moeda = (v: { toString(): string } | null | undefined) =>
    v === null || v === undefined ? "—" : Number(v.toString()).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (d: Date | null | undefined) =>
    d ? d.toLocaleString("pt-BR", { timeZone: TIMEZONE, dateStyle: "short", timeStyle: "short" }) : "—";
const texto = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : esc(v));
const multilinha = (v: string | null | undefined) => (v ? esc(v).replace(/\n/g, "<br>") : "—");

// versão imprimível da OS: HTML autônomo (sem dependências) com folha de estilo @media print.
// observações INTERNAS ficam fora de propósito: o documento é entregue ao cliente.
export async function imprimirOsUseCase({ id }: { id: string }): Promise<string> {
    const detalhe = await montarDetalheOs(id);
    const empresa = await prisma.assistencia.findFirst();
    const { os, visaoGeral, diagnostico } = detalhe;
    const end = visaoGeral.cliente.endereco;
    const cidadeEstado = end.cidade && end.estado ? `${end.cidade}/${end.estado}` : (end.cidade ?? end.estado);
    const endereco = [end.logradouro, end.numero, end.complemento, end.bairro, cidadeEstado, end.cep]
        .filter(Boolean)
        .join(", ");

    const linhasServicos = diagnostico.servicos.map((s) =>
        `<tr><td>${esc(s.nome)}${s.descricao ? `<br><small>${esc(s.descricao)}</small>` : ""}</td><td class="n">${s.quantidade}</td><td class="n">${moeda(s.valorUni)}</td><td class="n">${moeda(s.valorTotal)}</td></tr>`).join("")
        || `<tr><td colspan="4">Nenhum serviço informado.</td></tr>`;
    const linhasPecas = diagnostico.pecas.map((p) =>
        `<tr><td>${esc(p.nome)}${p.cod ? ` <small>(${esc(p.cod)})</small>` : ""}</td><td class="n">${esc(p.quantidade.toString())}</td><td class="n">${moeda(p.valorUnitarioCobrado)}</td><td class="n">${moeda(p.valorTotal)}</td></tr>`).join("")
        || `<tr><td colspan="4">Nenhuma peça utilizada.</td></tr>`;

    return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(os.codigo)}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;margin:24px}
  h1{font-size:18px;margin:0}h2{font-size:13px;margin:16px 0 6px;border-bottom:1px solid #999;padding-bottom:2px}
  table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}
  th{background:#eee}.n{text-align:right;white-space:nowrap}.grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}
  .cab{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px}.tag{font-weight:bold;color:#b00}
  .tot td{font-weight:bold}.ass{display:flex;gap:48px;margin-top:48px}.ass div{flex:1;border-top:1px solid #000;text-align:center;padding-top:4px}
  @media print{body{margin:0}}
</style></head><body>
<div class="cab">
  <div><h1>${texto(empresa?.nomeFantasia ?? empresa?.razaoSocial ?? "Ordem de Serviço")}</h1>
  <div>${texto([empresa?.telefone, empresa?.email].filter(Boolean).join(" · ") || null)}</div></div>
  <div style="text-align:right"><h1>${esc(os.codigo)}</h1>
  <div>Aberta em ${data(os.dataCriacao)}</div><div>${esc(os.tipo.nome ?? "")} · Status: ${esc(os.status.nome)}</div>
  ${os.status.etapa === "cancelado" ? `<div class="tag">OS CANCELADA${os.motivoCancelamento ? `: ${esc(os.motivoCancelamento)}` : ""}</div>` : ""}</div>
</div>

<h2>Cliente</h2>
<div class="grid"><div><b>Nome:</b> ${texto(visaoGeral.cliente.nome)}</div><div><b>CPF/CNPJ:</b> ${texto(visaoGeral.cliente.cpfCnpj)}</div>
<div><b>Telefone:</b> ${texto(visaoGeral.cliente.telefone)}</div><div><b>E-mail:</b> ${texto(visaoGeral.cliente.email)}</div>
<div style="grid-column:1/3"><b>Endereço:</b> ${texto(endereco || null)}</div></div>

<h2>Equipamento</h2>
<div class="grid"><div><b>Tipo:</b> ${texto(visaoGeral.equipamento.tipo)}</div><div><b>Marca/Modelo:</b> ${texto([visaoGeral.equipamento.marca, visaoGeral.equipamento.modelo].filter(Boolean).join(" ") || null)}</div>
<div><b>Cor:</b> ${texto(visaoGeral.equipamento.cor)}</div><div><b>Série/IMEI:</b> ${texto(visaoGeral.equipamento.serieImei)}</div>
<div style="grid-column:1/3"><b>Acessórios:</b> ${texto(visaoGeral.equipamento.acessorios)}</div></div>

<h2>Atendimento</h2>
<div class="grid"><div><b>Técnico:</b> ${texto(visaoGeral.tecnico?.nomeCompleto)}</div><div><b>Prazo:</b> ${data(os.prazo)}</div>
<div style="grid-column:1/3"><b>Defeito relatado:</b> ${multilinha(visaoGeral.problema)}</div>
<div style="grid-column:1/3"><b>Laudo técnico:</b> ${multilinha(diagnostico.laudoTecnico)}</div></div>

<h2>Serviços (mão de obra)</h2>
<table><tr><th>Serviço</th><th class="n">Qtd</th><th class="n">Valor unit.</th><th class="n">Total</th></tr>${linhasServicos}</table>
<h2>Peças</h2>
<table><tr><th>Peça</th><th class="n">Qtd</th><th class="n">Valor unit.</th><th class="n">Total</th></tr>${linhasPecas}</table>

<h2>Valores</h2>
<table>
<tr><td>Mão de obra</td><td class="n">${moeda(diagnostico.totais.maoDeObra)}</td></tr>
<tr><td>Peças</td><td class="n">${moeda(diagnostico.totais.pecas)}</td></tr>
<tr class="tot"><td>Total da OS</td><td class="n">${moeda(diagnostico.totais.total)}</td></tr>
${os.tipo.exigeOrcamento ? `<tr><td>Valor orçado</td><td class="n">${moeda(diagnostico.totais.orcado)}</td></tr><tr><td>Valor aprovado</td><td class="n">${moeda(diagnostico.totais.aprovado)}</td></tr>` : ""}
<tr><td>Valor pago</td><td class="n">${moeda(diagnostico.totais.pago)}</td></tr>
<tr class="tot"><td>Saldo a pagar</td><td class="n">${moeda(diagnostico.totais.saldo)}</td></tr>
</table>

<div class="ass"><div>Assinatura do cliente</div><div>Assinatura da assistência</div></div>
</body></html>`;
}
