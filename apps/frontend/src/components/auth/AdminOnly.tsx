import { ShieldAlert } from "lucide-react"
import { Outlet } from "react-router"
import { useIsAdmin } from "../../hooks/useSession"
import { ListEmptyState } from "../ListStatus"

// conveniência de interface: a autorização real continua sendo feita pela API
export function AdminOnly() {
  const isAdmin = useIsAdmin()

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-gray-secondary bg-white">
        <ListEmptyState
          description="Somente administradores podem gerenciar usuários."
          icon={ShieldAlert}
          title="Acesso restrito"
        />
      </div>
    )
  }

  return <Outlet />
}
