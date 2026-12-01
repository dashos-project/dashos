import { Bell, ChevronRight, Menu } from "lucide-react"
import { useEffect, useState } from "react"
import type { RefObject } from "react"
import { Link, useMatches } from "react-router"
import { useSession } from "../../hooks/useSession"
import { useSignOut } from "../../hooks/useSignOut"
import { initialsOf, profileLabel, shortNameOf } from "../../utils/user-profile"

interface TopbarProps {
  menuButtonRef: RefObject<HTMLButtonElement | null>
  onOpenMobileMenu: () => void
}

function getBreadcrumb(handle: unknown) {
  if (typeof handle === "object" && handle !== null && "breadcrumb" in handle && typeof handle.breadcrumb === "string") {
    return handle.breadcrumb
  }
  return undefined
}

export function Topbar({ menuButtonRef, onOpenMobileMenu }: TopbarProps) {
  const trail = useMatches().flatMap((match) => {
    const label = getBreadcrumb(match.handle)
    return label ? [{ label, to: match.pathname }] : []
  })
  const currentBreadcrumb = trail.length > 1 ? trail[trail.length - 1].label : undefined
  const parentBreadcrumb = trail[trail.length - 2]
  const [openPanel, setOpenPanel] = useState<"notifications" | "profile" | null>(null)
  const [profileMessage, setProfileMessage] = useState("")
  const session = useSession()
  const user = session?.scope === "full" ? session.user : null
  const userName = user?.name ?? ""
  const { signOut, signingOut } = useSignOut()

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPanel(null)
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [])

  const togglePanel = (panel: "notifications" | "profile") => {
    setProfileMessage("")
    setOpenPanel((current) => current === panel ? null : panel)
  }

  return (
    <header className="fixed top-0 right-0 left-[var(--sidebar-width)] z-30 flex h-[74px] items-center justify-between gap-4 border-b border-neutral-blue bg-light-gray-primary px-16 py-2.5 transition-[left] duration-[180ms] md:max-[1279px]:px-8 max-[767px]:inset-x-0 max-[767px]:h-[70px] max-[767px]:justify-between max-[767px]:px-5 max-[767px]:py-3 max-[380px]:px-3">
      <button
        aria-label="Abrir menu de navegação"
        className="hidden size-9 flex-none items-center justify-center rounded-lg border-0 bg-transparent text-stratus-blue-primary hover:bg-[rgb(0_27_72_/_8%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary max-[767px]:inline-flex"
        onClick={onOpenMobileMenu}
        ref={menuButtonRef}
        type="button"
      >
        <Menu aria-hidden="true" size={22} />
      </button>

      {currentBreadcrumb && parentBreadcrumb && (
        <nav aria-label="Trilha de navegação" className="min-w-0 max-[767px]:hidden">
          <ol className="m-0 flex min-w-0 list-none items-center gap-2 p-0 text-base leading-5">
            <li className="flex-none">
              <Link className="rounded-sm text-gray-primary no-underline hover:text-stratus-blue-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary" to={parentBreadcrumb.to}>{parentBreadcrumb.label}</Link>
            </li>
            <li aria-hidden="true" className="flex flex-none text-gray-primary"><ChevronRight size={14} /></li>
            <li className="min-w-0 truncate text-colors-black" aria-current="page">{currentBreadcrumb}</li>
          </ol>
        </nav>
      )}

      <div className="ml-auto flex items-center gap-6 max-[767px]:gap-4 max-[380px]:gap-2.5">
        <div className="relative">
          <button
            aria-expanded={openPanel === "notifications"}
            aria-label="Notificações"
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-stratus-blue-primary hover:bg-[rgb(0_27_72_/_7%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary"
            onClick={() => togglePanel("notifications")}
            type="button"
          >
            <Bell aria-hidden="true" size={18} strokeWidth={1.7} />
          </button>
          {openPanel === "notifications" && (
            <section aria-label="Notificações" className="absolute top-[calc(100%+10px)] right-0 z-[60] w-[min(280px,calc(100vw-24px))] rounded-lg border border-gray-secondary bg-white p-3 shadow-[0_8px_24px_rgb(0_0_0_/_12%)]">
              <h2 className="m-0 text-sm font-semibold leading-5 text-stratus-blue-primary">Notificações</h2>
              <p className="m-0 mt-2 text-[13px] leading-[18px] text-dark-gray-badge">Nenhuma notificação no momento.</p>
            </section>
          )}
        </div>

        <div className="relative">
          <button
            aria-expanded={openPanel === "profile"}
            aria-label={`Menu do perfil de ${userName}`}
            className="flex cursor-pointer items-center gap-4 rounded-[10px] border-0 bg-transparent p-1 px-2 text-left hover:bg-[rgb(0_27_72_/_7%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary min-[768px]:max-[1839px]:gap-2 max-[767px]:gap-2.5"
            onClick={() => togglePanel("profile")}
            type="button"
          >
            <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-regal-blue-primary text-lg font-semibold text-white shadow-[0_2px_5px_rgb(0_0_0_/_10%)] min-[768px]:max-[1839px]:size-9 min-[768px]:max-[1839px]:text-base max-[767px]:size-[38px] max-[767px]:text-base">{initialsOf(userName)}</span>
            <span className="flex min-w-[81px] flex-col leading-[22px] max-[767px]:min-w-0 max-[520px]:hidden">
              <span className="max-w-[18ch] truncate text-sm font-semibold text-colors-black max-[767px]:text-xs" title={userName}>{shortNameOf(userName)}</span>
              <span className="text-xs text-colors-gray-placeholder max-[767px]:hidden">{user && profileLabel(user.profileName)}</span>
            </span>
          </button>
          {openPanel === "profile" && (
            <div aria-label="Opções do perfil" className="absolute top-[calc(100%+10px)] right-0 z-[60] flex w-[min(280px,calc(100vw-24px))] flex-col gap-0.5 rounded-lg border border-gray-secondary bg-white p-1.5 shadow-[0_8px_24px_rgb(0_0_0_/_12%)]" role="menu">
              <button className="min-h-9 cursor-pointer rounded-lg border-0 bg-transparent px-2.5 py-2 text-left text-[13px] leading-[18px] text-soft-black hover:bg-[rgb(0_27_72_/_7%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary" onClick={() => setProfileMessage("Alteração de dados disponível em breve.")} role="menuitem" type="button">
                Alterar informações
              </button>
              <button className="min-h-9 cursor-pointer rounded-lg border-0 bg-transparent px-2.5 py-2 text-left text-[13px] leading-[18px] text-soft-black hover:bg-[rgb(0_27_72_/_7%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stratus-blue-primary" disabled={signingOut} onClick={() => void signOut()} role="menuitem" type="button">
                {signingOut ? "Saindo…" : "Sair"}
              </button>
              {profileMessage && <p className="m-0 mt-2 px-2.5 pb-1.5 text-[13px] leading-[18px] text-dark-gray-badge" role="status">{profileMessage}</p>}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
