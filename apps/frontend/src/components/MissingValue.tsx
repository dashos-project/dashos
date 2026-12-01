import { cn } from "../lib/utils"

export function MissingValue({ className }: { className?: string }) {
  return (
    <span className={cn("text-dark-gray-badge", className)}>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Não informado</span>
    </span>
  )
}
