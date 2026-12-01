import { Store } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { EditRecordDialog } from "../components/EditRecordDialog"
import { NewSupplierForm } from "../components/suppliers/NewSupplierForm"
import { SuppliersTable } from "../components/suppliers/SuppliersTable"
import { SuppliersToolbar } from "../components/suppliers/SuppliersToolbar"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemoteList } from "../hooks/useRemoteList"
import { useSupplierList } from "../hooks/useSupplierList"
import { useToast } from "../hooks/useToast"
import { toApiError } from "../services/http/errors/to-api-error"
import { listSuppliers, updateSupplier } from "../services/suppliers-api"
import type { Supplier } from "../types/supplier"

const DEFAULT_PAGE_SIZE = 9
export function Suppliers() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [statusTarget, setStatusTarget] = useState<Supplier | null>(null)
  const [changingStatus, setChangingStatus] = useState(false)
  const { toast } = useToast()
  const list = useSupplierList(pageSize)
  const { setSuppliers } = list
  const searchQuery = list.query.trim()
  const activeFilter = list.filters.statuses.length === 1 ? list.filters.statuses[0] === "active" : undefined
  const loadSuppliers = useCallback(
    (signal: AbortSignal) => listSuppliers({ busca: searchQuery || undefined, ativo: activeFilter }, signal),
    [searchQuery, activeFilter],
  )
  const { state, retry, updateItems } = useRemoteList(loadSuppliers)
  const { highlightedId, highlight } = useRecordHighlight(state.status === "success", list.pageOf, list.setPage)
  const suppliers = state.status === "success" ? state.items : []

  useEffect(() => {
    if (state.status === "success") setSuppliers(state.items)
  }, [setSuppliers, state])
  const refreshWithQuery = (query: string) => {
    list.setQuery(query)
    retry()
  }
  const refreshWithFilters = (filters: typeof list.filters) => {
    list.setFilters(filters)
    retry()
  }
  const clearFilters = () => {
    list.clearFilters()
    retry()
  }
  const clearAll = () => {
    list.clearAll()
    retry()
  }

  const closeSupplierEdit = () => setEditingSupplier(null)

  const replaceSupplier = (updated: Supplier) => {
    updateItems((current) => current.map((supplier) => supplier.id === updated.id ? updated : supplier))
    list.setSuppliers((current) => current.map((supplier) => supplier.id === updated.id ? updated : supplier))
  }

  const saveSupplier = (updated: Supplier) => {
    replaceSupplier(updated)
    setEditingSupplier(null)
    highlight(updated.id)
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || changingStatus) return
    const activate = !statusTarget.active
    setChangingStatus(true)
    try {
      const updated = await updateSupplier(statusTarget.id, { ativo: activate })
      replaceSupplier(updated)
      toast({
        variant: "success",
        title: activate ? "Fornecedor reativado!" : "Fornecedor desativado!",
        description: <>O fornecedor <strong className="font-semibold">{updated.tradeName}</strong> foi {activate ? "reativado" : "desativado"}.</>,
      })
    } catch (error) {
      const apiError = toApiError(error)
      toast({
        variant: "error",
        title: activate ? "Falha ao reativar" : "Falha ao desativar",
        description: <>Não foi possível alterar o status de <strong className="font-medium">{statusTarget.tradeName}</strong>.<br />{apiError.message}</>,
      })
    } finally {
      setChangingStatus(false)
      setStatusTarget(null)
    }
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:mb-2.5 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Fornecedores</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/fornecedores/novo"
        >
          <Store aria-hidden="true" size={16} />
          Novo fornecedor
        </Link>
      </header>

      <SuppliersToolbar
        activeFilterCount={list.activeFilterCount}
        filters={list.filters}
        onClearFilters={clearFilters}
        onFiltersChange={refreshWithFilters}
        onQueryChange={refreshWithQuery}
        onSortChange={list.setSort}
        query={list.query}
        sort={list.sort}
      />

      <section aria-labelledby="supplier-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="supplier-list-heading">Lista de fornecedores</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && <>{list.resultCount === 1 ? "1 fornecedor encontrado" : `${list.resultCount} fornecedores encontrados`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <SuppliersTable
          error={state.status === "error" ? state.error : null}
          hasRecords={suppliers.length > 0 || list.query !== "" || list.filters.statuses.length > 0}
          loading={state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={clearAll}
          onEdit={setEditingSupplier}
          onPageChange={list.setPage}
          onRetry={retry}
          onToggleActive={setStatusTarget}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={pageSize}
          highlightedId={highlightedId}
          suppliers={list.pageItems}
        />
      </section>

      <EditRecordDialog onClose={closeSupplierEdit} open={editingSupplier !== null} title="Editar fornecedor" titleId="edit-supplier-title">
        {editingSupplier && (
          <NewSupplierForm editing={{ supplier: editingSupplier, onSave: saveSupplier, onCancel: closeSupplierEdit }} key={editingSupplier.id} />
        )}
      </EditRecordDialog>

      <ConfirmDialog
        confirmLabel={statusTarget?.active === false ? "Reativar" : "Desativar"}
        description={statusTarget && (statusTarget.active ? (
          <>O fornecedor <strong className="font-semibold">{statusTarget.tradeName}</strong> ficará inativo e poderá ser reativado depois.</>
        ) : (
          <>O fornecedor <strong className="font-semibold">{statusTarget.tradeName}</strong> voltará a ficar ativo.</>
        ))}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void confirmStatusChange()}
        open={statusTarget !== null}
        pending={changingStatus}
        pendingLabel={statusTarget?.active === false ? "Reativando…" : "Desativando…"}
        title={statusTarget?.active === false ? "Reativar fornecedor?" : "Desativar fornecedor?"}
        tone={statusTarget?.active === false ? "default" : "danger"}
      />
    </div>
  )
}
