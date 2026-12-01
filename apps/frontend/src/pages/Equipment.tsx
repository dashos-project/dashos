import { MonitorSmartphone } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { EditRecordDialog } from "../components/EditRecordDialog"
import { EquipmentTable } from "../components/equipment/EquipmentTable"
import { EquipmentToolbar } from "../components/equipment/EquipmentToolbar"
import { NewEquipmentForm } from "../components/equipment/NewEquipmentForm"
import { useEquipmentList, type EquipmentRow } from "../hooks/useEquipmentList"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemoteList } from "../hooks/useRemoteList"
import { useToast } from "../hooks/useToast"
import { listEquipmentTypes, listEquipments, updateEquipment } from "../services/equipment-api"
import { toApiError } from "../services/http/errors/to-api-error"
import type { Equipment as EquipmentItem, EquipmentTypeItem } from "../types/equipment"

const DEFAULT_PAGE_SIZE = 9
const noEquipments: EquipmentItem[] = []

export function Equipment() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null)
  const [statusTarget, setStatusTarget] = useState<EquipmentRow | null>(null)
  const [changingStatus, setChangingStatus] = useState(false)
  const [types, setTypes] = useState<EquipmentTypeItem[]>([])

  const { toast } = useToast()
  const { state, retry, updateItems } = useRemoteList(listEquipments)
  const equipments = state.status === "success" ? state.items : noEquipments

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function loadTypes() {
      try {
        const typesData = await listEquipmentTypes(controller.signal)
        if (active) setTypes(typesData)
      } catch {
        // Fallback para tipos padrão caso haja falha
      }
    }

    void loadTypes()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const rows = useMemo<EquipmentRow[]>(() => equipments.map((item) => ({
    ...item,
    clientName: item.clientName || "Cliente não informado",
  })), [equipments])

  const brandOptions = useMemo(
    () => [...new Set(equipments.map((item) => item.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [equipments],
  )

  const typeOptions = useMemo(() => {
    if (types.length > 0) {
      return [...new Set(types.map((t) => t.descricao))].sort((a, b) => a.localeCompare(b, "pt-BR"))
    }
    return [...new Set(equipments.map((item) => item.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"))
  }, [types, equipments])

  const list = useEquipmentList(rows, pageSize)
  const { highlightedId, highlight } = useRecordHighlight(state.status === "success", list.pageOf, list.setPage)

  const closeEquipmentEdit = () => setEditingItem(null)

  const replaceEquipment = (updated: EquipmentItem) => {
    updateItems((items) => items.map((item) => (item.id === updated.id ? updated : item)))
  }

  const saveEquipment = (updated: EquipmentItem) => {
    replaceEquipment(updated)
    setEditingItem(null)
    highlight(updated.id)
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || changingStatus) return
    const activate = !statusTarget.active
    setChangingStatus(true)
    try {
      const updated = await updateEquipment(statusTarget.id, { ativo: activate })
      replaceEquipment(updated)
      toast({
        variant: "success",
        title: activate ? "Equipamento reativado!" : "Equipamento desativado!",
        description: <>O equipamento <strong className="font-semibold">{updated.name}</strong> foi {activate ? "reativado" : "desativado"}.</>,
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
    <div className="flex w-full min-w-0 flex-col gap-6 min-[1280px]:gap-[22px] min-[1280px]:has-data-fit-height:h-full min-[1280px]:has-data-fit-height:min-h-0">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:mb-2.5 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Equipamentos</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/equipamentos/novo"
        >
          <MonitorSmartphone aria-hidden="true" size={16} />
          Novo equipamento
        </Link>
      </header>

      <EquipmentToolbar
        activeFilterCount={list.activeFilterCount}
        brandOptions={brandOptions}
        filters={list.filters}
        onClearFilters={list.clearFilters}
        onFiltersChange={list.setFilters}
        onQueryChange={list.setQuery}
        onSortChange={list.setSort}
        query={list.query}
        sort={list.sort}
        typeOptions={typeOptions.length > 0 ? typeOptions : undefined}
      />

      <section aria-labelledby="equipment-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="equipment-list-heading">Lista de equipamentos</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && <>{list.resultCount === 1 ? "1 equipamento encontrado" : `${list.resultCount} equipamentos encontrados`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <EquipmentTable
          error={state.status === "error" ? state.error : null}
          hasRecords={equipments.length > 0}
          highlightedId={highlightedId}
          items={list.pageItems}
          loading={state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={list.clearAll}
          onEdit={(row) => setEditingItem(row)}
          onPageChange={list.setPage}
          onRetry={retry}
          onToggleActive={(row) => setStatusTarget(row)}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={pageSize}
        />
      </section>

      <EditRecordDialog onClose={closeEquipmentEdit} open={editingItem !== null} title="Editar equipamento" titleId="edit-equipment-title">
        {editingItem && (
          <NewEquipmentForm editing={{ item: editingItem, onSave: saveEquipment, onCancel: closeEquipmentEdit }} key={editingItem.id} />
        )}
      </EditRecordDialog>

      <ConfirmDialog
        confirmLabel={statusTarget?.active === false ? "Reativar" : "Desativar"}
        description={statusTarget && (statusTarget.active ? (
          <>O equipamento <strong className="font-semibold">{statusTarget.name}</strong> ficará inativo e poderá ser reativado depois.</>
        ) : (
          <>O equipamento <strong className="font-semibold">{statusTarget.name}</strong> voltará a ficar ativo.</>
        ))}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void confirmStatusChange()}
        open={statusTarget !== null}
        pending={changingStatus}
        pendingLabel={statusTarget?.active === false ? "Reativando…" : "Desativando…"}
        title={statusTarget?.active === false ? "Reativar equipamento?" : "Desativar equipamento?"}
        tone={statusTarget?.active === false ? "default" : "danger"}
      />
    </div>
  )
}
