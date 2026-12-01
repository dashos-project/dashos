import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./lib/env/env.js";
import { mainRoute } from "./infra/routes/usuario-route.js";
import { errorHandler } from "./infra/middlewares/error.handle.js";
import { tipoServicoRoute } from "./infra/routes/tipo-servico-route.js";
import { tipoEquipamentoRoute } from "./infra/routes/tipo-equipamento-route.js";
import { formaPagamentoRoute } from "./infra/routes/forma-pagamento-route.js";
import { clienteRoute } from "./infra/routes/cliente-route.js";
import { equipamentoRoute } from "./infra/routes/equipamento-route.js";
import { fornecedorRoute } from "./infra/routes/fornecedor-route.js";
import { pecaRoute } from "./infra/routes/peca-route.js";
import { produtoRoute } from "./infra/routes/produto-route.js";
import { ordemServicoRoute } from "./infra/routes/ordem-servico-route.js";
import { movimentacaoEstoqueRoute } from "./infra/routes/movimentacao-estoque-route.js";
import { vendaRoute } from "./infra/routes/venda-route.js";
import { despesaRoute } from "./infra/routes/despesa-route.js";

const app = express();
// hospedagem roda atrás de 1 proxy; necessário para o rate limit usar o IP real do cliente
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());

app.get("/health", (_request, response) => response.status(200).send({ status: "ok" }));

app.use("/", mainRoute);
app.use("/tipos-servico", tipoServicoRoute);
app.use("/tipos-equipamento", tipoEquipamentoRoute);
app.use("/formas-pagamento", formaPagamentoRoute);
app.use("/clientes", clienteRoute);
app.use("/equipamentos", equipamentoRoute);
app.use("/fornecedores", fornecedorRoute);
app.use("/pecas", pecaRoute);
app.use("/produtos", produtoRoute);
app.use("/ordens-servico", ordemServicoRoute);
app.use("/movimentacoes-estoque", movimentacaoEstoqueRoute);
app.use("/despesas", despesaRoute);
app.use("/vendas", vendaRoute);


app.use(errorHandler);
app.listen(env.PORT, () => console.log(`Server is running on port ${env.PORT}`));