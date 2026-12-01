import { Outlet, useMatches } from "react-router"
import { useEffect, useRef, useState } from "react"
import { cn } from "../../lib/utils"
import { Sidebar } from "./Sidebar"
import { Topbar } from "./Topbar"

const TABLET_QUERY = "(min-width: 768px) and (max-width: 1023px)"

// Rotas com `handle.fitViewport` ocupam a altura da viewport em todas as larguras e rolam internamente.
function fitsViewport(handle: unknown) {
  return typeof handle === "object" && handle !== null && "fitViewport" in handle && handle.fitViewport === true
}

export function AppLayout() {
  const fitViewport = useMatches().some((match) => fitsViewport(match.handle))
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia(TABLET_QUERY).matches)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null)
  const hadMobileSidebarOpen = useRef(false)

  useEffect(() => {
    const tabletQuery = window.matchMedia(TABLET_QUERY)
    const syncWithViewport = (event: MediaQueryListEvent) => setSidebarCollapsed(event.matches)

    tabletQuery.addEventListener("change", syncWithViewport)
    return () => tabletQuery.removeEventListener("change", syncWithViewport)
  }, [])

  useEffect(() => {
    if (!mobileSidebarOpen) {
      if (hadMobileSidebarOpen.current) {
        hadMobileSidebarOpen.current = false
        mobileMenuButtonRef.current?.focus()
      }
      return
    }

    hadMobileSidebarOpen.current = true

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSidebarOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [mobileSidebarOpen])

  return (
    <div
      className={cn(
        "relative min-h-screen w-full max-w-[100vw] bg-light-gray-primary [--sidebar-width:280px] data-[collapsed=true]:[--sidebar-width:72px] min-[768px]:max-[1279px]:[--sidebar-width:216px] min-[768px]:max-[1279px]:data-[collapsed=true]:[--sidebar-width:68px] max-[767px]:[--sidebar-width:0px] min-[1280px]:h-dvh min-[1280px]:overflow-hidden",
        fitViewport && "h-dvh min-h-0 overflow-hidden",
      )}
      data-collapsed={sidebarCollapsed}
    >
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {mobileSidebarOpen && (
        <button
          aria-label="Fechar menu de navegação"
          className="hidden border-0 bg-[rgb(0_0_0_/_38%)] max-[767px]:fixed max-[767px]:inset-0 max-[767px]:z-40 max-[767px]:block"
          onClick={() => setMobileSidebarOpen(false)}
          type="button"
        />
      )}

      <Topbar
        menuButtonRef={mobileMenuButtonRef}
        onOpenMobileMenu={() => setMobileSidebarOpen(true)}
      />

      <main
        aria-hidden={mobileSidebarOpen ? true : undefined}
        className={cn(
          "ml-[var(--sidebar-width)] min-h-screen min-w-0 w-[calc(100%_-_var(--sidebar-width))] px-[62px] pt-[106px] pb-8 transition-[margin-left] duration-[180ms] ease md:max-[1279px]:px-8 md:max-[1279px]:pt-[98px] md:max-[1279px]:pb-8 min-[1280px]:h-dvh min-[1280px]:min-h-0 min-[1280px]:overflow-y-auto min-[1280px]:px-12 min-[1280px]:max-[960px]:pt-[84px] min-[1280px]:max-[960px]:pb-4 max-[767px]:ml-0 max-[767px]:px-5 max-[767px]:pt-[98px] max-[767px]:pb-6 max-[380px]:px-3",
          fitViewport && "h-dvh min-h-0 overflow-y-auto",
        )}
        id="main-content"
        inert={mobileSidebarOpen}
      >
        <Outlet />
      </main>
    </div>
  )
}
