import { Link } from "react-router"
import { cn } from "../../lib/utils"
import type { SaleDetail } from "../../types/sale"
import { ServiceOrderDetailSection } from "../service-orders/ServiceOrderDetailSection"
import { boxClasses, compactSplitCellClasses, compactSplitRowClasses, NotInformed, ReviewItem, splitCellClasses, splitRowClasses, valueClasses } from "../service-orders/ServiceOrderInfo"
import { formatSaleDateTime } from "./sale-format"
import { SaleTypeBadge } from "./SaleBadges"

function OptionalValue({ value }: { value: string | null | undefined }) {
  return value ? <p className={valueClasses}>{value}</p> : <NotInformed />
}

export function SaleOverviewTab({ sale }: { sale: SaleDetail["sale"] }) {
  const { client } = sale

  return (
    // Em duas colunas os cards de cliente e venda ocupam a altura da aba com a mesma altura; o cancelamento, quando
    // existe, fica acima deles com a altura do próprio conteúdo.
    <div className={cn(
      "grid min-w-0 flex-1 content-start gap-3 min-[768px]:gap-4 @min-[720px]/tab:grid-cols-2 @min-[720px]/tab:content-stretch",
      sale.status === "cancelada" ? "@min-[720px]/tab:grid-rows-[auto_1fr]" : "@min-[720px]/tab:grid-rows-[1fr]",
    )}>
      {sale.status === "cancelada" && (
        <ServiceOrderDetailSection className="@min-[720px]/tab:col-span-2" id="sale-cancellation" title="Cancelamento">
          <div className={cn(boxClasses, splitRowClasses)}>
            <ReviewItem className={splitCellClasses} label="Cancelada em">
              <OptionalValue value={sale.cancellationDate ? formatSaleDateTime(sale.cancellationDate) : null} />
            </ReviewItem>
            <ReviewItem className={splitCellClasses} label="Motivo do cancelamento">
              {sale.cancellationReason ? <p className={cn(valueClasses, "whitespace-pre-line")}>{sale.cancellationReason}</p> : <NotInformed />}
            </ReviewItem>
          </div>
        </ServiceOrderDetailSection>
      )}

      <ServiceOrderDetailSection id="sale-client" title="Cliente">
        <ReviewItem className={boxClasses} label="Nome">
          {client ? <p className={valueClasses}>{client.name}</p> : <NotInformed>Consumidor final (sem cliente cadastrado)</NotInformed>}
        </ReviewItem>
        {client && (
          <>
            <div className={cn(boxClasses, compactSplitRowClasses)}>
              <ReviewItem className={compactSplitCellClasses} label="CPF/CNPJ"><OptionalValue value={client.cpfCnpj} /></ReviewItem>
              <ReviewItem className={compactSplitCellClasses} label="Telefone"><OptionalValue value={client.phone} /></ReviewItem>
            </div>
            <ReviewItem className={boxClasses} label="E-mail"><OptionalValue value={client.email} /></ReviewItem>
          </>
        )}
      </ServiceOrderDetailSection>

      <ServiceOrderDetailSection id="sale-info" title="Venda">
        <div className={cn(boxClasses, compactSplitRowClasses)}>
          <ReviewItem className={compactSplitCellClasses} label="Data e hora">
            <p className={valueClasses}><time dateTime={sale.date}>{formatSaleDateTime(sale.date)}</time></p>
          </ReviewItem>
          <ReviewItem className={compactSplitCellClasses} label="Responsável">
            <p className={valueClasses}>{sale.seller.fullName}</p>
          </ReviewItem>
        </div>
        <div className={cn(boxClasses, compactSplitRowClasses)}>
          <ReviewItem className={compactSplitCellClasses} label="Tipo de venda">
            <SaleTypeBadge className="w-fit min-w-[104px] font-semibold" type={sale.type} />
          </ReviewItem>
          <ReviewItem className={compactSplitCellClasses} label="Ordem de serviço">
            {sale.os ? (
              <p className={valueClasses}>
                <Link className="font-medium text-regal-blue-primary underline-offset-2 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary" to={`/ordens-de-servico/${sale.os.id}`}>
                  {sale.os.code ?? "Ver OS"}
                </Link>
              </p>
            ) : <NotInformed>Sem vínculo</NotInformed>}
          </ReviewItem>
        </div>
        <ReviewItem className={cn(boxClasses, "flex-1")} label="Observações">
          {sale.observations ? <p className={cn(valueClasses, "whitespace-pre-line")}>{sale.observations}</p> : <NotInformed>Nenhuma observação registrada</NotInformed>}
        </ReviewItem>
      </ServiceOrderDetailSection>
    </div>
  )
}
