import type { ReactNode } from "react"
import { cn } from "../../lib/utils"

// Blocos "Dado Apresentável" do Figma, compartilhados pela revisão da abertura e pelos detalhes da OS.
// As divisões lado a lado dependem de um ancestral `@container/review`.
const labelClasses = "m-0 text-sm leading-5 font-medium text-stratus-blue-primary"
export const valueClasses = "m-0 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]"
export const boxClasses = "min-w-0 rounded-xl border-[0.8px] border-botticcelli-blue px-4 py-3"

export function NotInformed({ children = "Não informado" }: { children?: ReactNode }) {
  return <p className={cn(valueClasses, "italic")}>{children}</p>
}

interface ReviewItemProps {
  label: string
  children: ReactNode
  className?: string
  headingLevel?: "h3" | "h4"
}

export function ReviewItem({ label, children, className, headingLevel: Heading = "h4" }: ReviewItemProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <Heading className={labelClasses}>{label}</Heading>
      {children}
    </div>
  )
}

// colunas lado a lado quando há espaço; empilhadas, com divisórias horizontais, em telas estreitas
export const splitRowClasses = "grid gap-4 @min-[640px]/review:grid-flow-col @min-[640px]/review:auto-cols-fr @min-[640px]/review:gap-0"
export const splitCellClasses = "border-botticcelli-blue not-last:border-b-[0.8px] not-last:pb-4 @min-[640px]/review:px-4 @min-[640px]/review:py-0 @min-[640px]/review:first:pl-0 @min-[640px]/review:last:pr-0 @min-[640px]/review:not-last:border-r-[0.8px] @min-[640px]/review:not-last:border-b-0"

// Variante para pares de valores curtos (ex.: Tipo de OS e Prazo de entrega), que cabem lado a lado em cards estreitos.
export const compactSplitRowClasses = "grid gap-4 @min-[320px]/review:grid-cols-2 @min-[320px]/review:gap-0"
export const compactSplitCellClasses = "border-botticcelli-blue not-last:border-b-[0.8px] not-last:pb-4 @min-[320px]/review:px-4 @min-[320px]/review:py-0 @min-[320px]/review:first:pl-0 @min-[320px]/review:last:pr-0 @min-[320px]/review:not-last:border-r-[0.8px] @min-[320px]/review:not-last:border-b-0"
