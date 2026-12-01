import { UserCheck, UserCog, Users as UsersIcon, UserX } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "../components/ConfirmDialog"
import { EditRecordDialog } from "../components/EditRecordDialog"
import { MetricCard } from "../components/home/MetricCard"
import { NewUserForm } from "../components/users/NewUserForm"
import { UsersTable } from "../components/users/UsersTable"
import { UsersToolbar } from "../components/users/UsersToolbar"
import { useRecordHighlight } from "../hooks/useRecordHighlight"
import { useRemoteList } from "../hooks/useRemoteList"
import { useSession } from "../hooks/useSession"
import { useToast } from "../hooks/useToast"
import { useUserList } from "../hooks/useUserList"
import { toApiError } from "../services/http/errors/to-api-error"
import { listUsers, updateUser } from "../services/users-api"
import type { MetricItem } from "../types/metric"
import type { User } from "../types/user"

const DEFAULT_PAGE_SIZE = 7
const noUsers: User[] = []

function userMetricsFor(users: User[], loaded: boolean): MetricItem[] {
  const activeUserCount = users.filter((user) => user.active).length
  const display = (value: number) => (loaded ? String(value) : "–")
  return [
    { label: "Total de usuários", value: display(users.length), icon: UsersIcon, iconTone: "sky" },
    { label: "Usuários ativos", value: display(activeUserCount), icon: UserCheck, iconTone: "green" },
    { label: "Usuários inativos", value: display(users.length - activeUserCount), icon: UserX, iconTone: "gray" },
  ]
}

export function Users() {
  const [tableCapacity, setTableCapacity] = useState<number | null>(null)
  const pageSize = tableCapacity ?? DEFAULT_PAGE_SIZE
  const { state, retry, updateItems } = useRemoteList(listUsers)
  const users = state.status === "success" ? state.items : noUsers
  const list = useUserList(users, pageSize)
  const { highlightedId, highlight } = useRecordHighlight(state.status === "success", list.pageOf, list.setPage)
  const userMetrics = userMetricsFor(users, state.status === "success")
  const session = useSession()
  const currentUserId = session?.scope === "full" ? session.user.id : null
  const { toast } = useToast()
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [statusTarget, setStatusTarget] = useState<User | null>(null)
  const [changingStatus, setChangingStatus] = useState(false)

  const closeUserEdit = () => setEditingUser(null)

  const replaceUser = (updated: User) => {
    updateItems((items) => items.map((item) => (item.id === updated.id ? updated : item)))
  }

  const saveUser = (updated: User) => {
    replaceUser(updated)
    setEditingUser(null)
    highlight(updated.id)
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || changingStatus) return
    const activate = !statusTarget.active
    setChangingStatus(true)
    try {
      const updated = await updateUser(statusTarget.id, { ativo: activate })
      replaceUser(updated)
      toast({
        variant: "success",
        title: activate ? "Usuário reativado!" : "Usuário desativado!",
        description: <>O usuário <strong className="font-semibold">{updated.name}</strong> foi {activate ? "reativado" : "desativado"}.</>,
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
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-[1280px]:flex-none">
        <h1 className="m-0 text-2xl leading-[31px] font-semibold text-stratus-blue-primary min-[768px]:max-[1279px]:text-xl min-[768px]:max-[1279px]:leading-[26px] min-[1280px]:text-[22px]">Usuários</h1>
        <Link
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-regal-blue-primary px-4 text-base font-semibold text-white no-underline shadow-[0_2px_5px_rgb(0_0_0_/_10%)] transition-colors hover:bg-stratus-blue-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[380px]:px-3"
          to="/usuarios/novo"
        >
          <UserCog aria-hidden="true" size={16} />
          Novo usuário
        </Link>
      </header>

      <section aria-labelledby="user-metrics-heading" className="@container min-[1280px]:flex-none">
        <h2 className="sr-only" id="user-metrics-heading">Indicadores dos usuários</h2>
        <div className="grid min-w-0 grid-cols-1 gap-3 @min-[540px]:grid-cols-3 @min-[1000px]:gap-4 @min-[1400px]:gap-6">
          {userMetrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
        </div>
      </section>

      <UsersToolbar
        activeFilterCount={list.activeFilterCount}
        filters={list.filters}
        onClearFilters={list.clearFilters}
        onFiltersChange={list.setFilters}
        onQueryChange={list.setQuery}
        onSortChange={list.setSort}
        query={list.query}
        sort={list.sort}
      />

      <section aria-labelledby="user-list-heading" className="flex min-h-0 flex-col min-[1280px]:flex-1">
        <h2 className="sr-only" id="user-list-heading">Lista de usuários</h2>
        <p aria-live="polite" className="sr-only">
          {state.status === "success" && <>{list.resultCount === 1 ? "1 usuário encontrado" : `${list.resultCount} usuários encontrados`}, página {list.page} de {list.pageCount}.</>}
        </p>
        <UsersTable
          currentUserId={currentUserId}
          error={state.status === "error" ? state.error : null}
          hasRecords={users.length > 0}
          loading={state.status === "loading"}
          onCapacityChange={setTableCapacity}
          onClearSearch={list.clearAll}
          onEdit={setEditingUser}
          onPageChange={list.setPage}
          onRetry={retry}
          onToggleActive={setStatusTarget}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={pageSize}
          highlightedId={highlightedId}
          users={list.pageItems}
        />
      </section>

      <EditRecordDialog onClose={closeUserEdit} open={editingUser !== null} title="Editar usuário" titleId="edit-user-title">
        {editingUser && (
          <NewUserForm
            editing={{ user: editingUser, isCurrentUser: editingUser.id === currentUserId, onSave: saveUser, onCancel: closeUserEdit }}
            key={editingUser.id}
          />
        )}
      </EditRecordDialog>

      <ConfirmDialog
        confirmLabel={statusTarget?.active === false ? "Reativar" : "Desativar"}
        description={statusTarget && (statusTarget.active ? (
          <>O usuário <strong className="font-semibold">{statusTarget.name}</strong> perderá o acesso ao sistema imediatamente. O histórico é mantido e ele poderá ser reativado depois.</>
        ) : (
          <>O usuário <strong className="font-semibold">{statusTarget.name}</strong> voltará a ter acesso ao sistema.</>
        ))}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void confirmStatusChange()}
        open={statusTarget !== null}
        pending={changingStatus}
        pendingLabel={statusTarget?.active === false ? "Reativando…" : "Desativando…"}
        title={statusTarget?.active === false ? "Reativar usuário?" : "Desativar usuário?"}
        tone={statusTarget?.active === false ? "default" : "danger"}
      />
    </div>
  )
}
