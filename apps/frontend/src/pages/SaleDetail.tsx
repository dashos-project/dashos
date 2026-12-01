import { ClipboardList, FileX, Package, Wallet } from "lucide-react"
import { Tabs } from "radix-ui"
import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router"
import { CountBadge } from "../components/CountBadge"
import { ListEmptyState, ListErrorState, ListLoadingState } from "../components/ListStatus"
import { PaymentModal } from "../components/payments/PaymentModal"
import { CancelSaleDialog } from "../components/sales/CancelSaleDialog"
import { SaleDetailHeader } from "../components/sales/SaleDetailHeader"
import { SaleItemsTab } from "../components/sales/SaleItemsTab"
import { SaleOverviewTab } from "../components/sales/SaleOverviewTab"
import { SalePaymentsTab } from "../components/sales/SalePaymentsTab"
import { detailCardClasses } from "../components/service-orders/ServiceOrderDetailHeader"
import { Button } from "../components/ui/button"
import { formPageTitleClasses } from "../components/ui/form-layout"
import { useSaleDetail } from "../hooks/useSaleDetail"
import { useCanHandlePayments } from "../hooks/useSession"
import { useToast } from "../hooks/useToast"
import { cn } from "../lib/utils"
import { toApiError } from "../services/http/errors/to-api-error"
import {
  addSaleProduct,
  applySaleDiscount,
  cancelSale,
  registerSalePayment,
  removeSaleProduct,
} from "../services/sales-api"
import type { PaymentSubmission } from "../types/payment"
import type { SaleDetail as SaleDetailData } from "../types/sale"
import { sumMoney } from "../utils/money"

const tabTriggerClasses = "inline-flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-b-2 border-transparent px-1.5 py-2 text-center text-xs leading-4 font-medium text-dark-gray-badge transition-colors hover:text-stratus-blue-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stratus-blue-primary data-[state=active]:border-stratus-blue-primary data-[state=active]:font-semibold data-[state=active]:text-stratus-blue-primary min-[640px]:min-h-11 min-[640px]:flex-row min-[640px]:gap-2 min-[640px]:px-2 min-[640px]:text-sm min-[640px]:leading-5"
const tabPanelClasses = "@container/tab flex min-w-0 flex-1 flex-col pt-3 outline-none min-[768px]:pt-4"
// contador das abas: fundo azul claro, diferente da badge contornada das tabelas
const tabCountClasses = "min-w-6 border-transparent bg-light-blue-badge px-1.5 py-0.5 text-[13px] leading-5 font-semibold"

// A Nova venda encaminha para cá com `openPayment`, para o recebimento seguir direto após o registro da venda.
function requestsPayment(state: unknown) {
  return typeof state === "object" && state !== null && "openPayment" in state && state.openPayment === true
}

function PageTitle() {
  return <h1 className={cn(formPageTitleClasses, "flex-none")}>Detalhes da venda</h1>
}

export function SaleDetail() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { state, reload, refresh, updateData } = useSaleDetail(id)
  const { toast } = useToast()
  const canHandlePayments = useCanHandlePayments()

  const [tab, setTab] = useState("overview")
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [paymentRequested, setPaymentRequested] = useState(() => requestsPayment(location.state))
  const [cancelModalOpen, setCancelModalOpen] = useState(false)
  const [mutationBusy, setMutationBusy] = useState(false)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const [recoveryRequired, setRecoveryRequired] = useState(false)
  const [recoveryLoading, setRecoveryLoading] = useState(false)
  const [recoveryError, setRecoveryError] = useState<string | null>(null)
  const mutationLock = useRef(false)

  // o pedido vale só para a chegada: recarregar a página não reabre o pagamento
  useEffect(() => {
    if (requestsPayment(location.state)) navigate(".", { replace: true, state: null })
  }, [location.state, navigate])

  if (state.status === "loading") {
    return (
      <div aria-busy="true" className="flex w-full min-w-0 flex-col gap-3 min-[768px]:gap-4">
        <PageTitle />
        <div className={cn(detailCardClasses, "overflow-hidden")}>
          <ListLoadingState label="Carregando detalhes da venda…" rowCount={6} rowHeight={56} />
        </div>
      </div>
    )
  }

  if (state.status === "error") {
    return (
      <div className="flex w-full min-w-0 flex-col gap-3 min-[768px]:gap-4">
        <PageTitle />
        <div className={cn(detailCardClasses, "grid min-h-[320px] place-content-center p-6")}>
          {state.error.status === 404
            ? <ListEmptyState description="A venda não existe ou foi removida. Confira o endereço ou volte à lista de vendas." icon={FileX} title="Venda não encontrada" />
            : <ListErrorState error={state.error} onRetry={reload} />}
        </div>
      </div>
    )
  }

  const { sale, products, payments, totals, actions } = state.data

  const isFromOs = sale.type === "O" || sale.os !== null
  const blocked = mutationBusy || recoveryRequired
  const currentActions = {
    editable: actions.editable && !isFromOs,
    canRegisterPayment: actions.canRegisterPayment && canHandlePayments && !isFromOs,
    canCancel: actions.canCancel && !isFromOs,
  }

  if (paymentRequested) {
    setPaymentRequested(false)
    if (currentActions.canRegisterPayment) setPaymentModalOpen(true)
  }

  const retrySaleRefresh = async () => {
    if (recoveryLoading) return
    setRecoveryLoading(true)
    setRecoveryError(null)
    try {
      const currentSale = await refresh()
      if (!currentSale) {
        setRecoveryError("Não foi possível carregar a venda.")
        return
      }
      updateData(currentSale)
      setRecoveryRequired(false)
      setMutationError("O estado da venda foi recarregado. Confira os dados antes de tentar outra alteração.")
    } catch (error) {
      const apiError = toApiError(error)
      setRecoveryError(apiError.status === 500
        ? "Não foi possível carregar a venda."
        : apiError.serverMessage?.trim() || apiError.message)
    } finally {
      setRecoveryLoading(false)
    }
  }

  const runSaleMutation = async (
    successTitle: string,
    successDescription: string,
    operation: () => Promise<SaleDetailData>,
  ) => {
    if (mutationLock.current || recoveryRequired) return false

    mutationLock.current = true
    setMutationBusy(true)
    setMutationError(null)
    setRecoveryError(null)

    try {
      const updatedSale = await operation()
      updateData(updatedSale)
      toast({ variant: "success", title: successTitle, description: successDescription })
      return true
    } catch (error) {
      const apiError = toApiError(error)
      const message = apiError.serverMessage?.trim() || apiError.message
      setMutationError(message)
      toast({ variant: "error", title: "Falha ao atualizar venda", description: message })

      if (apiError.status === 500) {
        setRecoveryRequired(true)
        setRecoveryLoading(true)
        try {
          const currentSale = await refresh()
          if (!currentSale) {
            setRecoveryError("Não foi possível carregar a venda.")
          } else {
            updateData(currentSale)
            setRecoveryRequired(false)
            setMutationError(`${message} O estado da venda foi recarregado; confira os dados antes de tentar novamente.`)
          }
        } catch (refreshError) {
          const refreshApiError = toApiError(refreshError)
          setRecoveryError(refreshApiError.status === 500
            ? "Não foi possível carregar a venda."
            : refreshApiError.serverMessage?.trim() || refreshApiError.message)
        } finally {
          setRecoveryLoading(false)
        }
      }

      return false
    } finally {
      mutationLock.current = false
      setMutationBusy(false)
    }
  }

  const handleAddProduct = (produtoId: string, quantidade: number, valorUnitario?: number) =>
    runSaleMutation("Produto adicionado", "O item foi adicionado à venda com sucesso.", () => addSaleProduct(sale.id, { produtoId, quantidade, valorUnitario }))

  const handleRemoveProduct = (linhaId: string) =>
    runSaleMutation("Produto removido", "O item foi removido da venda.", () => removeSaleProduct(sale.id, linhaId))

  const handleApplyDiscount = (descontoTotal: number) =>
    runSaleMutation("Desconto aplicado", "O desconto foi atualizado.", () => applySaleDiscount(sale.id, { descontoTotal }))

  const handleRegisterPayment = (submission: PaymentSubmission) =>
    runSaleMutation("Pagamento registrado", "O recebimento foi lançado na venda.", () => registerSalePayment(sale.id, submission))

  const handleConfirmCancel = (motivo: string) =>
    runSaleMutation("Venda cancelada", "A venda foi cancelada com sucesso.", () => cancelSale(sale.id, { motivo }))

  return (
    // A rota ocupa a altura da viewport (handle `fitViewport`): o card das abas cresce até o limite inferior da área
    // principal, sem gerar rolagem enquanto o conteúdo couber nele.
    <div className="flex min-h-full w-full min-w-0 flex-col gap-3 min-[768px]:gap-4">
      <PageTitle />

      {mutationError && (
        <div className="flex flex-col gap-2 rounded-xl border-[0.8px] border-danger-primary/30 bg-light-danger px-4 py-3 text-sm text-danger-primary" role="alert">
          <p className="m-0">{mutationError}</p>
          {recoveryRequired && (
            recoveryLoading ? (
              <p className="m-0" role="status">Atualizando os dados da venda antes de permitir outra tentativa…</p>
            ) : (
              <>
                {recoveryError && <p className="m-0">{recoveryError}</p>}
                <Button className="self-start" onClick={() => void retrySaleRefresh()} type="button" variant="outline">
                  Tentar novamente
                </Button>
              </>
            )
          )}
        </div>
      )}

      <SaleDetailHeader
        canCancel={currentActions.canCancel}
        canRegisterPayment={currentActions.canRegisterPayment}
        disabled={blocked}
        onCancel={() => setCancelModalOpen(true)}
        onRegisterPayment={() => setPaymentModalOpen(true)}
        sale={sale}
        totals={totals}
      />

      <Tabs.Root className={cn(detailCardClasses, "flex flex-1 flex-col px-3 pb-3 min-[768px]:px-5 min-[768px]:pb-5")} onValueChange={setTab} value={tab}>
        <Tabs.List aria-label="Informações da venda" className="flex flex-none border-b-[0.8px] border-light-gray-badge">
          <Tabs.Trigger className={tabTriggerClasses} value="overview">
            <ClipboardList aria-hidden="true" className="flex-none" size={16} />
            Resumo
          </Tabs.Trigger>
          <Tabs.Trigger className={tabTriggerClasses} value="items">
            <Package aria-hidden="true" className="flex-none" size={16} />
            <span className="inline-flex items-center gap-1.5">
              Produtos
              <CountBadge className={tabCountClasses} count={products.length} />
            </span>
          </Tabs.Trigger>
          <Tabs.Trigger className={tabTriggerClasses} value="payments">
            <Wallet aria-hidden="true" className="flex-none" size={16} />
            <span className="inline-flex items-center gap-1.5">
              Pagamentos
              <CountBadge className={tabCountClasses} count={payments.length} />
            </span>
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content className={tabPanelClasses} value="overview">
          <SaleOverviewTab sale={sale} />
        </Tabs.Content>
        <Tabs.Content className={tabPanelClasses} value="items">
          <SaleItemsTab
            editable={currentActions.editable}
            items={products}
            onAddProduct={handleAddProduct}
            onApplyDiscount={handleApplyDiscount}
            onRemoveProduct={handleRemoveProduct}
            pending={blocked}
            totals={totals}
          />
        </Tabs.Content>
        <Tabs.Content className={tabPanelClasses} value="payments">
          <SalePaymentsTab canceled={sale.status === "cancelada"} payments={payments} totals={totals} />
        </Tabs.Content>
      </Tabs.Root>

      {paymentModalOpen && (
        <PaymentModal
          defaultAmount={totals.balance}
          description={`Registre um recebimento da ${sale.code}. Pagamentos parciais são permitidos.`}
          history={payments.map((payment) => ({
            id: payment.id,
            method: payment.paymentMethod,
            amount: sumMoney([payment.amountPaid, -payment.change]),
            received: payment.amountPaid,
            change: payment.change,
            installments: payment.installments,
            date: payment.date,
            valid: true,
          }))}
          mode="register"
          onOpenChange={setPaymentModalOpen}
          onSubmit={handleRegisterPayment}
          open
          pending={mutationBusy}
          summary={{ total: totals.total, paid: totals.paid, balance: totals.balance }}
          totalLabel="Valor da venda"
        />
      )}

      <CancelSaleDialog onConfirmCancel={handleConfirmCancel} onOpenChange={setCancelModalOpen} open={cancelModalOpen} />
    </div>
  )
}
