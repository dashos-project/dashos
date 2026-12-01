import type { ReactNode } from "react"
import logo from "../../assets/images/DashOS-logo-branca.png"

export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh w-full grid-rows-[auto_1fr] bg-[linear-gradient(192.54deg,var(--stratus-blue-primary)_22.915%,var(--green-oil-badge)_85.829%)]">
      <header className="flex justify-center px-4 pt-8 min-[768px]:justify-start min-[768px]:px-10 min-[768px]:pt-10 min-[1280px]:px-[61px] min-[1280px]:pt-[45px]">
        <img alt="DashOS" className="block h-10 w-auto min-[768px]:h-12 min-[1280px]:h-[52px]" height={192} src={logo} width={765} />
      </header>

      <main className="flex min-w-0 items-center justify-center px-4 py-8 min-[768px]:px-10 [@media(min-width:768px)_and_(max-width:1279px)_and_(min-height:800px)]:pb-[120px] [@media(min-width:1280px)_and_(min-height:800px)]:pb-[129px]">
        {children}
      </main>
    </div>
  )
}
