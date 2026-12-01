import { cn } from "../../lib/utils"
import type { ClientPersonType } from "../../types/client"

const personTypeToneClasses = {
  PF: "bg-light-amber-badge text-amber-primary-badge",
  PJ: "bg-botticcelli-blue text-regal-blue-primary",
} satisfies Record<ClientPersonType, string>

const personTypeLabels = {
  PF: "Pessoa Física",
  PJ: "Pessoa Jurídica",
} satisfies Record<ClientPersonType, string>

interface BadgeProps {
  className?: string
}

export function ClientPersonTypeBadge({ personType, className }: BadgeProps & { personType: ClientPersonType }) {
  return (
    <span
      className={cn("inline-flex w-10 flex-none items-center justify-center rounded-2xl py-1 text-xs leading-4 font-semibold", personTypeToneClasses[personType], className)}
      title={personTypeLabels[personType]}
    >
      <span aria-hidden="true">{personType}</span>
      <span className="sr-only">{personTypeLabels[personType]}</span>
    </span>
  )
}
