import { Wrench } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { EditRecordDialog } from "../components/EditRecordDialog"
import { NewServiceForm } from "../components/services/NewServiceForm"
import { ServicesTable } from "../components/services/ServicesTable"
import { ServicesToolbar } from "../components/services/ServicesToolbar"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemoteList } from "../hooks/useRemoteList"
import { useServiceList } from "../hooks/useServiceList"
import { useToast } from "../hooks/useToast"
import { toApiError } from "../services/http/errors/to-api-error"
import { listServices, updateService } from "../services/services-api"
import type { Service } from "../types/service"

const DEFAULT_PAGE_SIZE = 9
const noServices: Service[] = []

export function Services() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const [editingService, setEditingService] = useState<Service | null>(null)
  const [statusTarget, setStatusTarget] = useState<Service | null>(null)
  const [changingStatus, setChangingStatus] = useState(false)
  const { toast } = useToast()
  const { state, retry, updateItems } = useRemoteList(listServices)
  const services = state.status === "success" ? state.items : noServices
  const list = useServiceList(services, pageSize)
  const { highlightedId, highlight } = useRecordHighlight(state.status === "success", list.pageOf, list.setPage)

  const closeServiceEdit = () => setEditingService(null)

  const replaceService = (updated: Service) => {
    updateItems((items) => items.map((item) => (item.id === updated.id ? { ...updated, serviceOrderCount: updated.serviceOrderCount ?? item.serviceOrderCount } : item)))
  }

  const saveService = (updated: Service) => {
    replaceService(updated)
    setEditingService(null)
    highlight(String(updated.id))
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || changingStatus) return
    const activate = !statusTarget.active
    setChangingStatus(true)
    try {
      const updated = await updateService(statusTarget.id, { ativo: activate })
      replaceService(updated)
      toast({
        variant: "success",
        title: activate ? "Serviço reativado!" : "Serviço desativado!",
        description: <>O serviço <strong className="font-semibold">{updated.name}</strong> foi {activate ? "reativado" : "desativado"}.</>,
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
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Serviços</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/servicos/novo"
        >
          <Wrench aria-hidden="true" size={16} />
          Novo serviço
        </Link>
      </header>

      <ServicesToolbar
        activeFilterCount={list.activeFilterCount}
        filters={list.filters}
        onClearFilters={list.clearFilters}
        onFiltersChange={list.setFilters}
        onQueryChange={list.setQuery}
        onSortChange={list.setSort}
        query={list.query}
        sort={list.sort}
      />

      <section aria-labelledby="service-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="service-list-heading">Lista de serviços</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && <>{list.resultCount === 1 ? "1 serviço encontrado" : `${list.resultCount} serviços encontrados`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <ServicesTable
          error={state.status === "error" ? state.error : null}
          hasRecords={services.length > 0}
          loading={state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={list.clearAll}
          onEdit={setEditingService}
          onPageChange={list.setPage}
          onToggleActive={setStatusTarget}
          onRetry={retry}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={pageSize}
          highlightedId={highlightedId}
          services={list.pageItems}
        />
      </section>

      <EditRecordDialog onClose={closeServiceEdit} open={editingService !== null} title="Editar serviço" titleId="edit-service-title">
        {editingService && (
          <NewServiceForm editing={{ service: editingService, onSave: saveService, onCancel: closeServiceEdit }} key={editingService.id} />
        )}
      </EditRecordDialog>

      <ConfirmDialog
        confirmLabel={statusTarget?.active === false ? "Reativar" : "Desativar"}
        description={statusTarget && (statusTarget.active ? (
          <>O serviço <strong className="font-semibold">{statusTarget.name}</strong> ficará inativo. O cadastro e o histórico nas ordens de serviço são mantidos, e ele pode ser reativado depois.</>
        ) : (
          <>O serviço <strong className="font-semibold">{statusTarget.name}</strong> voltará a ficar ativo.</>
        ))}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void confirmStatusChange()}
        open={statusTarget !== null}
        pending={changingStatus}
        pendingLabel={statusTarget?.active === false ? "Reativando…" : "Desativando…"}
        title={statusTarget?.active === false ? "Reativar serviço?" : "Desativar serviço?"}
        tone={statusTarget?.active === false ? "default" : "danger"}
      />
    </div>
  )
}
