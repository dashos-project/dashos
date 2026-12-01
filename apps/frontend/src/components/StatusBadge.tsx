import { cn } from "../lib/utils"

export function StatusBadge({ active, className }: { active: boolean, className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-full max-w-[104px] items-center justify-center rounded-full border-[0.8px] py-1 text-[13px] leading-4 font-medium whitespace-nowrap",
        active ? "border-light-green-check-badge bg-light-green-check-badge text-green-check-badge" : "border-light-gray-badge bg-light-gray-badge text-dark-gray-badge",
        className,
      )}
    >
      {active ? "Ativo" : "Inativo"}
    </span>
  )
}
