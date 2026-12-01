import { cn } from "../../lib/utils"
import type { SaleStatus, SaleType } from "../../types/sale"
import { saleStatusLabels, saleTypeLabels } from "./sale-format"

const statusToneClasses = {
  aberta: "bg-light-amber-badge text-amber-primary-badge",
  finalizada: "bg-light-green-check-badge text-green-check-badge",
  cancelada: "bg-light-danger text-danger-primary",
} satisfies Record<SaleStatus, string>

const typeToneClasses = {
  A: "bg-light-violet-badge text-indigo-badge",
  O: "bg-light-navy-blue-badge text-navy-blue-badge",
} satisfies Record<SaleType, string>

const badgeClasses = "inline-flex min-w-0 items-center justify-center rounded-full px-3 py-1 text-center text-[13px] leading-4 font-medium whitespace-nowrap"

interface BadgeProps {
  className?: string
}

export function SaleStatusBadge({ status, className }: BadgeProps & { status: SaleStatus }) {
  return <span className={cn(badgeClasses, statusToneClasses[status], className)}>{saleStatusLabels[status]}</span>
}

export function SaleTypeBadge({ type, className }: BadgeProps & { type: SaleType }) {
  return <span className={cn(badgeClasses, typeToneClasses[type], className)}>{saleTypeLabels[type]}</span>
}
