import { cn } from "../lib/utils"
import { MissingValue } from "./MissingValue"

interface CountBadgeProps {
  // nulo: contagem não informada pela API
  count: number | null
  className?: string
}

// Quantidade relacionada a um registro (ex.: OS por cliente/serviço, itens de uma venda).
export function CountBadge({ count, className }: CountBadgeProps) {
  if (count === null) return <MissingValue />
  return (
    <span className={cn("inline-flex min-w-10 items-center justify-center rounded-full border-[0.8px] border-stratus-blue-primary bg-transparent px-2 py-1 text-xs leading-4 font-medium text-stratus-blue-primary tabular-nums", className)}>
      {count.toLocaleString("pt-BR")}
    </span>
  )
}
