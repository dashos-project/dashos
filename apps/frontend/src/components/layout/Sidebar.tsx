import { useEffect, useRef, type KeyboardEvent } from "react"
import { NavLink } from "react-router"
import { useIsAdmin } from "../../hooks/useSession"
import { cn } from "../../lib/utils"
import {
  ArrowDownUp,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  MonitorSmartphone,
  Package,
  PanelLeft,
  ShoppingCart,
  Store,
  User,
  UserCog,
  Wrench,
  X,
} from "lucide-react"

// Arquivo servido de public/: o mesmo usado como favicon em index.html.
const LOGO_SRC = "/assets/DashOS_Nova_Versao.png"

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onToggleCollapsed: () => void
  onCloseMobile: () => void
}

const navigationGroups = [
  {
    label: "Operação",
    items: [
      { label: "Visão geral", icon: LayoutDashboard, to: "/" },
      { label: "Ordem de serviço", icon: ClipboardList, to: "/ordens-de-servico" },
      { label: "Vendas", icon: ShoppingCart, to: "/vendas" },
    ],
  },
  {
    label: "Estoque",
    items: [
      { label: "Produtos", icon: Package, to: "/estoque/produtos" },
      { label: "Peças", icon: Cpu, to: "/estoque/pecas" },
      { label: "Movimentações", icon: ArrowDownUp, to: "/estoque/movimentacoes" },
    ],
  },
  {
    label: "Gestão",
    items: [
      { label: "Serviço", icon: Wrench, to: "/servicos" },
      { label: "Equipamento", icon: MonitorSmartphone, to: "/equipamentos" },
      { label: "Cliente", icon: User, to: "/clientes" },
      { label: "Fornecedor", icon: Store, to: "/fornecedores" },
      { label: "Usuários", icon: UserCog, to: "/usuarios", adminOnly: true },
    ],
  },
]

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onCloseMobile,
}: SidebarProps) {
  const sidebarRef = useRef<HTMLElement>(null)
  const mobileCloseRef = useRef<HTMLButtonElement>(null)
  const isAdmin = useIsAdmin()

  useEffect(() => {
    if (mobileOpen) mobileCloseRef.current?.focus()
  }, [mobileOpen])

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!mobileOpen || event.key !== "Tab" || !sidebarRef.current) return

    const focusable = Array.from(
      sidebarRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getClientRects().length > 0)
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return (
    <aside
      aria-label="Navegação principal"
      aria-modal={mobileOpen ? true : undefined}
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex h-screen h-dvh w-[var(--sidebar-width)] flex-col gap-10 min-[1280px]:gap-12 overflow-x-hidden overflow-y-auto rounded-tr-2xl border-x border-t-0 border-b-0 border-neutral-blue bg-botticcelli-blue px-4 py-6 shadow-[0_3px_10px_rgb(0_0_0_/_5%)] transition-[width_180ms_ease,transform_220ms_ease] motion-reduce:transition-none max-[767px]:w-[min(280px,calc(100vw-48px))] max-[767px]:items-stretch max-[767px]:rounded-tr-2xl max-[767px]:rounded-br-2xl max-[767px]:rounded-tl-none max-[767px]:rounded-bl-none max-[767px]:p-4 max-[767px]:-translate-x-[105%] max-[767px]:data-[mobile-open=true]:translate-x-0",
        collapsed && "items-center px-[10px] max-[767px]:items-stretch max-[767px]:p-4",
      )}
      data-collapsed={collapsed}
      data-mobile-open={mobileOpen}
      onKeyDown={handleKeyDown}
      ref={sidebarRef}
      role={mobileOpen ? "dialog" : undefined}
    >
      <div className={cn("flex min-h-[42px] items-center justify-between gap-2", collapsed && "w-full justify-center", collapsed && "max-[767px]:justify-between")}>
        {!collapsed && <img alt="DashOS" className="block aspect-[3/1] h-auto max-h-[52px] min-w-0 flex-1 object-contain object-left min-[1280px]:max-w-[156px]" height={52} src={LOGO_SRC} width={156} />}

        <button
          aria-label="Recolher menu lateral"
          className="inline-flex size-9 flex-none cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-stratus-blue-primary hover:bg-[rgb(0_27_72_/_8%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary min-[1280px]:size-11 max-[767px]:hidden"
          onClick={onToggleCollapsed}
          title={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
          type="button"
        >
          <PanelLeft aria-hidden="true" size={26} strokeWidth={1.6} />
        </button>

        <button
          aria-label="Fechar menu de navegação"
          className="hidden size-9 flex-none cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-stratus-blue-primary hover:bg-[rgb(0_27_72_/_8%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[767px]:inline-flex"
          onClick={onCloseMobile}
          ref={mobileCloseRef}
          type="button"
        >
          <X aria-hidden="true" size={20} />
        </button>
      </div>

      <nav aria-label="Seções do DashOS" className="flex flex-col gap-[30px]">
        {navigationGroups.map((group) => (
          <div className={cn("flex flex-col gap-3", collapsed && "w-full items-center", collapsed && "max-[767px]:w-auto max-[767px]:items-stretch")} key={group.label}>
            <h2 className={cn("m-0 px-[10px] text-xs leading-4 font-bold tracking-[0.02em] text-stratus-blue-primary uppercase", collapsed && "hidden", collapsed && "max-[767px]:block")}>{group.label}</h2>
            <div className={cn("flex flex-col gap-3 min-[768px]:gap-1", collapsed && "w-full", collapsed && "max-[767px]:w-auto")}>
              {group.items.filter((item) => isAdmin || !("adminOnly" in item)).map(({ icon: Icon, label, to }) => (
                <NavLink
                  end={to === "/"}
                  aria-label={collapsed ? label : undefined}
                  className={({ isActive }) => cn(
                    "flex min-h-9 items-center gap-2 overflow-hidden rounded-md px-[10px] py-2 text-sm leading-[21px] whitespace-nowrap text-soft-black no-underline transition-[background-color_150ms_ease,color_150ms_ease] hover:bg-[rgb(0_27_72_/_7%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary",
                    isActive && "min-h-9 bg-stratus-blue-primary py-2 font-bold text-light-gray-primary hover:bg-stratus-blue-primary",
                    collapsed && "w-14 justify-center p-[10px]",
                    collapsed && "max-[767px]:w-auto max-[767px]:justify-start",
                  )}
                  key={label}
                  onClick={onCloseMobile}
                  to={to}
                  title={collapsed ? label : undefined}
                >
                  <Icon aria-hidden="true" size={18} strokeWidth={1.6} />
                  <span className={cn("overflow-hidden text-ellipsis", collapsed && "sr-only max-[767px]:not-sr-only max-[767px]:whitespace-nowrap")}>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  )
}
