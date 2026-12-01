import { cn } from "../../lib/utils"
import { formPageTitleClasses } from "../ui/form-layout"

// Mesmo formato dos cards da tela, sem a borda azul: durante o carregamento só a sombra separa os blocos do fundo.
const skeletonCardClasses = "min-w-0 rounded-2xl bg-white shadow-[0_3px_10px_rgb(0_0_0_/_5%)]"

function Bone({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-md bg-light-gray-badge motion-reduce:animate-none", className)} />
}

function SectionSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border-[0.8px] border-gray-secondary p-3 min-[768px]:p-4">
      <Bone className="h-4 w-28" />
      <div className="grid min-w-0 gap-3 min-[480px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2 rounded-lg bg-light-gray-primary p-3">
          <Bone className="h-3 w-16" />
          <Bone className="h-4 w-3/4" />
        </div>
        <div className="flex min-w-0 flex-col gap-2 rounded-lg bg-light-gray-primary p-3">
          <Bone className="h-3 w-20" />
          <Bone className="h-4 w-2/3" />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2 rounded-lg bg-light-gray-primary p-3">
        <Bone className="h-3 w-24" />
        <Bone className="h-4 w-1/2" />
      </div>
    </div>
  )
}

// Reproduz a estrutura da tela de detalhes (cabeçalho, timeline, abas e painel de ações) enquanto a OS é carregada,
// com o mesmo grid da página para que o conteúdo real ocupe as mesmas posições ao chegar.
export function ServiceOrderDetailSkeleton() {
  return (
    <div aria-busy="true" className="flex min-h-full w-full min-w-0 flex-col gap-3 min-[768px]:gap-4 min-[1280px]:h-full min-[1280px]:min-h-0">
      <h1 className={cn(formPageTitleClasses, "flex-none")}>Detalhes da OS</h1>
      <p className="sr-only" role="status">Carregando detalhes da OS…</p>

      <div className="flex min-w-0 flex-1 flex-col gap-3 min-[768px]:gap-4 min-[1280px]:grid min-[1280px]:min-h-0 min-[1280px]:grid-cols-[minmax(0,1fr)_220px]">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className={cn(skeletonCardClasses, "flex flex-col gap-3 px-4 py-3 min-[768px]:px-5")}>
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 min-[640px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] min-[640px]:gap-x-5">
              <Bone className="h-6 w-32" />
              <div className="flex flex-col items-end gap-1 min-[640px]:items-center">
                <Bone className="h-3 w-24" />
                <Bone className="h-6 w-28" />
              </div>
              <div className="col-span-2 flex gap-2 min-[640px]:col-span-1 min-[640px]:justify-end">
                <Bone className="h-6 w-24 rounded-full" />
                <Bone className="h-6 w-28 rounded-full" />
              </div>
            </div>
            <Bone className="h-10 w-full min-[1280px]:hidden" />
          </div>

          <div className={cn(skeletonCardClasses, "flex-none px-4 py-4")}>
            <div className="grid grid-flow-col auto-cols-fr gap-2">
              {Array.from({ length: 5 }, (_, index) => (
                <div className="flex min-w-0 flex-col items-center gap-2" key={index}>
                  <Bone className="size-8 rounded-full" />
                  <Bone className="h-3 w-full max-w-20" />
                </div>
              ))}
            </div>
          </div>

          <div className={cn(skeletonCardClasses, "flex flex-1 flex-col gap-4 px-3 pb-3 min-[768px]:px-5 min-[768px]:pb-4")}>
            <div className="flex border-b-[0.8px] border-light-gray-badge">
              {Array.from({ length: 3 }, (_, index) => (
                <div className="flex min-h-12 flex-1 items-center justify-center px-2 min-[640px]:min-h-11" key={index}>
                  <Bone className="h-4 w-full max-w-28" />
                </div>
              ))}
            </div>
            <div className="grid min-w-0 gap-3 min-[768px]:gap-4 min-[1024px]:grid-cols-2">
              <SectionSkeleton />
              <SectionSkeleton />
            </div>
          </div>
        </div>

        <div className={cn(skeletonCardClasses, "hidden flex-col gap-3 p-4 min-[1280px]:flex")}>
          <Bone className="mx-auto h-5 w-28" />
          {Array.from({ length: 4 }, (_, index) => <Bone className="h-9 w-full rounded-lg" key={index} />)}
        </div>
      </div>
    </div>
  )
}
