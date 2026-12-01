import { LoaderCircle, PackageSearch, RotateCw, Search, X } from "lucide-react"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"
import { cn } from "../../lib/utils"
import { RequestCanceledError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { searchProducts } from "../../services/products-api"
import type { ProductItem } from "../../types/product"
import { formatCurrency } from "../../utils/format-currency"
import { Input } from "../ui/input"

const SEARCH_DEBOUNCE_MS = 300
const MIN_SEARCH_LENGTH = 2

export interface CatalogProductState {
  selected: boolean
  // unidades já incluídas no carrinho, para respeitar o saldo em estoque
  inCart: number
}

interface ProductCatalogProps {
  searchId: string
  onSelect: (product: ProductItem) => void
  productState: (product: ProductItem) => CatalogProductState
  autoFocus?: boolean
  disabled?: boolean
  className?: string
}

type CatalogState =
  | { status: "loading" }
  | { status: "error", message: string }
  | { status: "success", products: ProductItem[] }

function unavailableReason(product: ProductItem, inCart: number) {
  if (product.salePrice === null) return "Sem preço"
  if (product.currentStock <= 0) return "Sem estoque"
  if (inCart >= product.currentStock) return "Limite do estoque"
  return null
}

export function ProductCatalog({ searchId, onSelect, productState, autoFocus = false, disabled = false, className }: ProductCatalogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const trimmed = query.trim()
  const search = useDebouncedValue(trimmed.length >= MIN_SEARCH_LENGTH ? trimmed : "", SEARCH_DEBOUNCE_MS)
  const [state, setState] = useState<CatalogState>({ status: "loading" })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const deferredStart = window.setTimeout(() => {
      setState({ status: "loading" })
      searchProducts(search, controller.signal).then(
        (products) => setState({ status: "success", products }),
        (error: unknown) => {
          const apiError = toApiError(error)
          if (apiError instanceof RequestCanceledError || controller.signal.aborted) return
          setState({ status: "error", message: apiError.serverMessage?.trim() || apiError.message })
        },
      )
    })
    return () => {
      window.clearTimeout(deferredStart)
      controller.abort()
    }
  }, [search, attempt])

  const products = state.status === "success" ? state.products : []
  const pendingSearch = (trimmed.length >= MIN_SEARCH_LENGTH ? trimmed : "") !== search

  // Enter inclui o primeiro produto disponível, permitindo a operação só pelo teclado (ou leitor de código de barras).
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return
    event.preventDefault()
    if (pendingSearch || disabled) return
    const first = products.find((product) => unavailableReason(product, productState(product).inCart) === null)
    if (first) onSelect(first)
  }

  return (
    <div className={cn("@container/catalog flex min-h-0 min-w-0 flex-col gap-3", className)}>
      <div className="relative flex-none">
        <label className="sr-only" htmlFor={searchId}>Buscar produto por nome ou código</label>
        {state.status === "loading" || pendingSearch
          ? <LoaderCircle aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 animate-spin text-soft-black/50 motion-reduce:animate-none" size={16} />
          : <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft-black/50" size={16} />}
        <Input
          autoComplete="off"
          autoFocus={autoFocus}
          className="h-11 rounded-lg border-light-gray-badge bg-light-gray-primary pr-10 pl-10 text-base text-soft-black placeholder:text-soft-black/50 focus-visible:border-regal-blue-primary focus-visible:ring-regal-blue-primary/20 md:text-sm [&::-webkit-search-cancel-button]:appearance-none"
          id={searchId}
          maxLength={150}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar produto por nome ou código"
          ref={inputRef}
          type="search"
          value={query}
        />
        {query && (
          <button
            aria-label="Limpar busca"
            className="absolute top-1/2 right-2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-soft-black hover:bg-light-gray-badge focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stratus-blue-primary"
            onClick={() => {
              setQuery("")
              inputRef.current?.focus()
            }}
            type="button"
          >
            <X aria-hidden="true" size={15} strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="-m-1 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
        {state.status === "loading" ? (
          <div aria-hidden="true" className="grid grid-cols-1 gap-2 @min-[420px]/catalog:grid-cols-2 @min-[720px]/catalog:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="flex h-[104px] flex-col gap-2 rounded-xl border-[0.8px] border-gray-secondary p-3" key={index}>
                <span className="h-3.5 w-3/4 animate-pulse rounded-full bg-light-gray-badge motion-reduce:animate-none" />
                <span className="h-3 w-1/3 animate-pulse rounded-full bg-light-gray-badge motion-reduce:animate-none" />
                <span className="mt-auto h-4 w-1/2 animate-pulse rounded-full bg-light-gray-badge motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        ) : state.status === "error" ? (
          <div className="grid justify-items-center gap-3 rounded-xl bg-light-danger p-5 text-center" role="alert">
            <p className="m-0 text-sm text-danger-primary">Não foi possível carregar os produtos. {state.message}</p>
            <button
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 text-sm font-semibold text-regal-blue-primary hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
              onClick={() => setAttempt((current) => current + 1)}
              type="button"
            >
              <RotateCw aria-hidden="true" size={15} />
              Tentar novamente
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="grid justify-items-center gap-2 rounded-xl bg-light-gray-primary p-6 text-center" role="status">
            <PackageSearch aria-hidden="true" className="text-regal-blue-primary" size={24} />
            <p className="m-0 text-sm font-semibold text-soft-black">Nenhum produto encontrado</p>
            {search && <p className="m-0 text-sm text-dark-gray-badge">Revise o nome ou o código buscado.</p>}
          </div>
        ) : (
          <ul aria-label="Produtos" className="m-0 grid list-none grid-cols-1 gap-2 p-0 @min-[420px]/catalog:grid-cols-2 @min-[720px]/catalog:grid-cols-3">
            {products.map((product) => {
              const { selected, inCart } = productState(product)
              const reason = unavailableReason(product, inCart)
              const outOfStock = product.currentStock <= 0
              return (
                <li className="min-w-0" key={product.id}>
                  <button
                    aria-label={reason ? `${product.name}: ${reason}` : `Adicionar ${product.name}, ${formatCurrency(product.salePrice ?? 0)}`}
                    aria-pressed={selected || undefined}
                    className={cn(
                      "relative flex h-full min-h-[104px] w-full min-w-0 cursor-pointer flex-col gap-1 rounded-xl border-[0.8px] border-gray-secondary bg-white p-3 text-left transition-colors hover:border-regal-blue-primary hover:bg-light-gray-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary disabled:cursor-not-allowed disabled:bg-grey-1 disabled:hover:border-gray-secondary",
                      selected && "border-regal-blue-primary bg-light-blue-badge/50 hover:bg-light-blue-badge/50",
                    )}
                    disabled={disabled || reason !== null}
                    onClick={() => onSelect(product)}
                    type="button"
                  >
                    {inCart > 0 && (
                      <span aria-hidden="true" className="absolute top-2 right-2 inline-flex min-w-6 items-center justify-center rounded-full bg-regal-blue-primary px-1.5 text-xs leading-6 font-semibold text-white tabular-nums">
                        {inCart}
                      </span>
                    )}
                    <span className={cn("line-clamp-2 text-sm leading-5 font-semibold text-soft-black [overflow-wrap:anywhere]", inCart > 0 && "pr-8")}>{product.name}</span>
                    <span className="text-xs text-dark-gray-badge">{product.code}</span>
                    <span className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-1">
                      <span className={cn("text-base font-bold tabular-nums", product.salePrice === null ? "text-dark-gray-badge" : "text-stratus-blue-primary")}>
                        {product.salePrice === null ? "Sem preço" : formatCurrency(product.salePrice)}
                      </span>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums", outOfStock ? "bg-light-danger text-danger-primary" : "bg-light-gray-badge text-dark-gray-badge")}>
                        {outOfStock ? "Sem estoque" : `${product.currentStock} em estoque`}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
