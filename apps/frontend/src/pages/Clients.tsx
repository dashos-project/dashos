import { UserPlus } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { EditRecordDialog } from "../components/EditRecordDialog"
import { NewClientForm } from "../components/clients/NewClientForm"
import { ClientsTable } from "../components/clients/ClientsTable"
import { ClientsToolbar } from "../components/clients/ClientsToolbar"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemoteList } from "../hooks/useRemoteList"
import { useClientList } from "../hooks/useClientList"
import { useToast } from "../hooks/useToast"
import { toApiError } from "../services/http/errors/to-api-error"
import { listClients, updateClient } from "../services/clients-api"
import type { Client } from "../types/client"

const DEFAULT_PAGE_SIZE = 9
const noClients: Client[] = []

export function Clients() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [statusTarget, setStatusTarget] = useState<Client | null>(null)
  const [changingStatus, setChangingStatus] = useState(false)
  const { toast } = useToast()
  const { state, retry, updateItems } = useRemoteList(listClients)
  const clients = state.status === "success" ? state.items : noClients
  const list = useClientList(clients, pageSize)
  const { highlightedId, highlight } = useRecordHighlight(state.status === "success", list.pageOf, list.setPage)

  const closeClientEdit = () => setEditingClient(null)

  const replaceClient = (updated: Client) => {
    updateItems((items) => items.map((item) => (item.id === updated.id ? { ...updated, serviceOrderCount: updated.serviceOrderCount ?? item.serviceOrderCount } : item)))
  }

  const saveClient = (updated: Client) => {
    replaceClient(updated)
    setEditingClient(null)
    highlight(updated.id)
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || changingStatus) return
    const activate = !statusTarget.active
    setChangingStatus(true)
    try {
      const updated = await updateClient(statusTarget.id, { ativo: activate })
      replaceClient(updated)
      toast({
        variant: "success",
        title: activate ? "Cliente reativado!" : "Cliente desativado!",
        description: <>O cliente <strong className="font-semibold">{updated.name}</strong> foi {activate ? "reativado" : "desativado"}.</>,
      })
    } catch (error) {
      const apiError = toApiError(error)
      toast({
        variant: "error",
        title: activate ? "Falha ao reativar" : "Falha ao desativar",
        description: <>Não foi possível alterar o status de <strong className="font-medium">{statusTarget.name}</strong>.<br />{apiError.message}</>,
      })
    } finally {
      setChangingStatus(false)
      setStatusTarget(null)
    }
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:h-full min-[1280px]:min-h-0 min-[1280px]:gap-[22px]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:mb-2.5 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Clientes</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/clientes/novo"
        >
          <UserPlus aria-hidden="true" size={16} />
          Novo cliente
        </Link>
      </header>

      <ClientsToolbar
        activeFilterCount={list.activeFilterCount}
        filters={list.filters}
        onClearFilters={list.clearFilters}
        onFiltersChange={list.setFilters}
        onQueryChange={list.setQuery}
        onSortChange={list.setSort}
        query={list.query}
        sort={list.sort}
      />

      <section aria-labelledby="client-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="client-list-heading">Lista de clientes</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && <>{list.resultCount === 1 ? "1 cliente encontrado" : `${list.resultCount} clientes encontrados`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <ClientsTable
          highlightedId={highlightedId}
          clients={list.pageItems}
          error={state.status === "error" ? state.error : null}
          hasRecords={clients.length > 0}
          loading={state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={list.clearAll}
          onEdit={setEditingClient}
          onPageChange={list.setPage}
          onRetry={retry}
          onToggleActive={setStatusTarget}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={pageSize}
        />
      </section>

      <EditRecordDialog onClose={closeClientEdit} open={editingClient !== null} title="Editar cliente" titleId="edit-client-title">
        {editingClient && (
          <NewClientForm editing={{ client: editingClient, onSave: saveClient, onCancel: closeClientEdit }} key={editingClient.id} />
        )}
      </EditRecordDialog>

      <ConfirmDialog
        confirmLabel={statusTarget?.active === false ? "Reativar" : "Desativar"}
        description={statusTarget && (statusTarget.active ? (
          <>O cliente <strong className="font-semibold">{statusTarget.name}</strong> ficará inativo e poderá ser reativado depois.</>
        ) : (
          <>O cliente <strong className="font-semibold">{statusTarget.name}</strong> voltará a ficar ativo.</>
        ))}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void confirmStatusChange()}
        open={statusTarget !== null}
        pending={changingStatus}
        pendingLabel={statusTarget?.active === false ? "Reativando…" : "Desativando…"}
        title={statusTarget?.active === false ? "Reativar cliente?" : "Desativar cliente?"}
        tone={statusTarget?.active === false ? "default" : "danger"}
      />
    </div>
  )
}
