import { ArrowLeft, LoaderCircle, ShoppingCart, Trash2 } from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import { ProductCatalog } from "../components/sales/ProductCatalog"
import { detailCardClasses } from "../components/service-orders/ServiceOrderDetailHeader"
import { primaryActionClasses, secondaryActionClasses } from "../components/ui/form-actions"
import { SelectField, TextareaField } from "../components/ui/form-field"
import { formPageTitleClasses, formScrollbarClasses } from "../components/ui/form-layout"
import { QuantityStepper } from "../components/ui/quantity-stepper"
import { useToast } from "../hooks/useToast"
import { cn } from "../lib/utils"
import { listClients } from "../services/clients-api"
import { toApiError } from "../services/http/errors/to-api-error"
import { createSale } from "../services/sales-api"
import type { Client } from "../types/client"
import type { ProductItem } from "../types/product"
import { formatCurrency } from "../utils/format-currency"
import { sumMoney } from "../utils/money"

const NO_CLIENT_VALUE = "no-client"

interface CartLine {
  product: ProductItem & { salePrice: number }
  quantity: number
}

const panelTitleClasses = "m-0 flex items-center gap-2 text-lg leading-6 font-semibold text-stratus-blue-primary"

export function NewSale() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [clients, setClients] = useState<Client[]>([])
  const [clientLoading, setClientLoading] = useState(true)
  const [clientError, setClientError] = useState<string | null>(null)
  const [clientValue, setClientValue] = useState(NO_CLIENT_VALUE)
  const [observations, setObservations] = useState("")
  const [lines, setLines] = useState<CartLine[]>([])
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    listClients(controller.signal).then(
      (items) => {
        if (!active) return
        setClients(items.filter((client) => client.active))
        setClientLoading(false)
      },
      (error: unknown) => {
        if (!active) return
        setClientError(toApiError(error).message)
        setClientLoading(false)
      },
    )

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const total = sumMoney(lines.map((line) => line.product.salePrice * line.quantity))
  const units = lines.reduce((sum, line) => sum + line.quantity, 0)
  const clientOptions = [
    { value: NO_CLIENT_VALUE, label: "Consumidor final (sem cliente)" },
    ...clients.map((client) => ({ value: client.id, label: client.name })),
  ]

  const addProduct = (product: ProductItem) => {
    const salePrice = product.salePrice
    if (salePrice === null || product.currentStock <= 0) return

    setSubmitError(null)
    setLines((current) => {
      const existing = current.find((line) => line.product.id === product.id)
      if (!existing) return [...current, { product: { ...product, salePrice }, quantity: 1 }]
      return current.map((line) => line.product.id === product.id
        ? { product: { ...product, salePrice }, quantity: Math.min(product.currentStock, line.quantity + 1) }
        : line)
    })
  }

  const updateQuantity = (productId: string, quantity: number) => {
    setLines((current) => current.map((line) => line.product.id === productId
      ? { ...line, quantity: Math.min(line.product.currentStock, Math.max(1, quantity)) }
      : line))
  }

  const removeProduct = (productId: string) => {
    setLines((current) => current.filter((line) => line.product.id !== productId))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting || lines.length === 0) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      const saleId = await createSale({
        clienteId: clientValue === NO_CLIENT_VALUE ? null : clientValue,
        observacoes: observations.trim() || null,
        produtos: lines.map((line) => ({
          produtoId: line.product.id,
          quantidade: line.quantity,
          valorUnitario: line.product.salePrice,
        })),
      })
      toast({ variant: "success", title: "Venda registrada", description: "A venda foi registrada com sucesso." })
      navigate(`/vendas/${saleId}`, { state: { openPayment: true } })
    } catch (error) {
      const apiError = toApiError(error)
      setSubmitError(apiError.serverMessage?.trim() || apiError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const submitButton = (className?: string) => (
    <button
      aria-disabled={submitting || undefined}
      className={cn(primaryActionClasses, "disabled:cursor-not-allowed disabled:opacity-60", className)}
      disabled={lines.length === 0}
      form="new-sale-form"
      type="submit"
    >
      {submitting ? (
        <>
          <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
          Registrando…
        </>
      ) : "Registrar venda"}
    </button>
  )

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 min-[1280px]:h-full min-[1280px]:min-h-0">
      <h1 className={cn(formPageTitleClasses, "flex-none")} id="new-sale-title">Nova venda</h1>

      <form
        aria-busy={submitting}
        aria-labelledby="new-sale-title"
        className="grid min-w-0 gap-4 min-[1024px]:grid-cols-[minmax(0,1fr)_360px] min-[1024px]:items-start min-[1280px]:min-h-0 min-[1280px]:flex-1 min-[1280px]:grid-cols-[minmax(0,1fr)_400px] min-[1280px]:items-stretch"
        id="new-sale-form"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <section aria-labelledby="sale-catalog-title" className={cn(detailCardClasses, "flex flex-col gap-4 p-4 min-[768px]:p-5 min-[1280px]:min-h-0")}>
          <h2 className={panelTitleClasses} id="sale-catalog-title">Produtos</h2>
          <ProductCatalog
            autoFocus
            className="max-h-[min(68dvh,640px)] min-[1280px]:max-h-none min-[1280px]:flex-1"
            disabled={submitting}
            onSelect={addProduct}
            productState={(product) => ({ selected: false, inCart: lines.find((line) => line.product.id === product.id)?.quantity ?? 0 })}
            searchId="sale-product-search"
          />
        </section>

        <aside
          aria-labelledby="sale-cart-title"
          className={cn(detailCardClasses, "flex scroll-mt-24 flex-col gap-4 p-4 min-[768px]:p-5 min-[1024px]:sticky min-[1024px]:top-[98px] min-[1024px]:max-h-[calc(100dvh-130px)] min-[1280px]:static min-[1280px]:max-h-none min-[1280px]:min-h-0")}
          id="sale-cart"
        >
          <div className="flex flex-none items-center justify-between gap-3">
            <h2 className={panelTitleClasses} id="sale-cart-title">
              <ShoppingCart aria-hidden="true" size={20} strokeWidth={1.8} />
              Carrinho
            </h2>
            <span className="rounded-full bg-light-blue-badge px-2.5 py-0.5 text-xs font-semibold text-regal-blue-primary tabular-nums">
              {units} {units === 1 ? "item" : "itens"}
            </span>
          </div>

          <fieldset className="m-0 flex min-h-0 min-w-0 flex-1 flex-col gap-4 border-0 p-0" disabled={submitting}>
            <legend className="sr-only">Dados da venda</legend>
            <div className="flex-none">
              <SelectField
                id="sale-client"
                label="Cliente"
                loading={clientLoading}
                name="clienteId"
                onValueChange={setClientValue}
                options={clientOptions}
                placeholder="Selecione o cliente"
                searchPlaceholder="Buscar cliente"
                value={clientValue}
              />
              {clientError && <p className="m-0 mt-1.5 text-xs text-danger-primary" role="status">Não foi possível carregar os clientes. {clientError}</p>}
            </div>

            <div aria-live="polite" className={cn("-mx-1 min-h-[120px] flex-1 overflow-y-auto overscroll-contain px-1", formScrollbarClasses)}>
              {lines.length === 0 ? (
                <div className="grid h-full min-h-[120px] place-content-center justify-items-center gap-2 rounded-xl border-[0.8px] border-dashed border-light-gray-badge p-4 text-center">
                  <ShoppingCart aria-hidden="true" className="text-dark-gray-badge" size={22} />
                  <p className="m-0 text-sm text-dark-gray-badge">Selecione produtos no catálogo para incluí-los na venda.</p>
                </div>
              ) : (
                <ul aria-label="Itens do carrinho" className="m-0 flex list-none flex-col p-0">
                  {lines.map((line) => (
                    <li className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b-[0.8px] border-light-gray-badge py-3 first:pt-0 last:border-b-0" key={line.product.id}>
                      <div className="min-w-0">
                        <p className="m-0 text-sm leading-5 font-semibold text-soft-black [overflow-wrap:anywhere]">{line.product.name}</p>
                        <p className="m-0 text-xs text-dark-gray-badge tabular-nums">{line.product.code} · {formatCurrency(line.product.salePrice)} un.</p>
                      </div>
                      <button
                        aria-label={`Remover ${line.product.name}`}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-danger-primary transition-colors hover:bg-light-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-primary"
                        onClick={() => removeProduct(line.product.id)}
                        title="Remover"
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={17} strokeWidth={1.6} />
                      </button>
                      <QuantityStepper
                        className="justify-self-start"
                        disabled={submitting}
                        itemName={line.product.name}
                        max={line.product.currentStock}
                        onChange={(quantity) => updateQuantity(line.product.id, quantity)}
                        value={line.quantity}
                      />
                      <p className="m-0 text-right text-sm font-semibold text-stratus-blue-primary tabular-nums">{formatCurrency(line.product.salePrice * line.quantity)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <TextareaField
              className="flex-none"
              controlClassName="min-h-16"
              id="sale-observations"
              label="Observações (opcional)"
              maxLength={1000}
              onChange={(event) => setObservations(event.target.value)}
              placeholder="Adicione observações para esta venda"
              rows={2}
              value={observations}
            />
          </fieldset>

          <section aria-label="Resumo da venda" className="flex flex-none flex-col gap-3 rounded-xl bg-light-gray-primary p-4">
            <div className="flex items-baseline justify-between gap-3 text-sm text-soft-black">
              <span>Subtotal ({units} {units === 1 ? "unidade" : "unidades"})</span>
              <span className="font-medium tabular-nums">{formatCurrency(total)}</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t-[0.8px] border-light-gray-badge pt-3">
              <span className="text-base font-semibold text-soft-black">Total</span>
              <output aria-live="polite" className="text-2xl font-bold text-stratus-blue-primary tabular-nums" form="new-sale-form">{formatCurrency(total)}</output>
            </div>
          </section>

          {submitError && <p className="m-0 flex-none rounded-lg bg-light-danger p-3 text-sm text-danger-primary" role="alert">{submitError}</p>}

          <div className="flex flex-none flex-wrap items-center justify-between gap-3">
            <Link className={secondaryActionClasses} to="/vendas">
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </Link>
            {submitButton("flex-1")}
          </div>
        </aside>
      </form>

      {lines.length > 0 && (
        <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-xl bg-stratus-blue-primary px-4 py-3 text-light-gray-primary shadow-[0_8px_24px_rgb(0_27_72_/_20%)] min-[1024px]:hidden">
          <a className="flex min-w-0 flex-col rounded-sm text-light-gray-primary no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" href="#sale-cart">
            <span className="text-xs">{units} {units === 1 ? "item" : "itens"} · ver carrinho</span>
            <span className="text-lg font-bold tabular-nums">{formatCurrency(total)}</span>
          </a>
          {submitButton("bg-white text-stratus-blue-primary hover:bg-light-gray-primary aria-disabled:hover:bg-white")}
        </div>
      )}
    </div>
  )
}
