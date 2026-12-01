import { cn } from "../../lib/utils"
import type { StockItemKind, StockLevel } from "../../types/stock"
import { formatShortUnits } from "../../utils/stock"

const levelLabels: Record<StockLevel, string> = { normal: "Normal", low: "Baixo", out: "Sem estoque" }

const levelToneClasses = {
  normal: "border-light-green-check-badge bg-light-green-check-badge text-green-check-badge",
  low: "border-light-amber-badge bg-light-amber-badge text-amber-primary-badge",
  out: "border-light-danger bg-light-danger text-danger-primary",
} satisfies Record<StockLevel, string>

const quantityToneClasses = {
  normal: "border-green-check-badge text-green-check-badge",
  low: "border-amber-primary-badge text-amber-primary-badge",
  out: "border-danger-primary text-danger-primary",
} satisfies Record<StockLevel, string>

const pillClasses = "inline-flex min-w-0 items-center justify-center rounded-full border-[0.8px] px-2.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap tabular-nums"

export function StockLevelBadge({ level, active = true, className }: { level: StockLevel, active?: boolean, className?: string }) {
  // item inativo não está disponível para venda/OS: o status prevalece sobre a situação do saldo
  if (!active) {
    return <span className={cn(pillClasses, "w-full max-w-[104px] border-light-gray-badge bg-light-gray-badge py-1 text-[13px] text-dark-gray-badge", className)}>Inativo</span>
  }
  return <span className={cn(pillClasses, "w-full max-w-[104px] py-1 text-[13px]", levelToneClasses[level], className)}>{levelLabels[level]}</span>
}

export function StockQuantityPill({ quantity, level, className }: { quantity: number, level: StockLevel, className?: string }) {
  return <span className={cn(pillClasses, quantityToneClasses[level], className)}>{formatShortUnits(quantity)}</span>
}

const kindLabels: Record<StockItemKind, string> = { part: "Peça", product: "Produto" }

export function StockItemKindBadge({ kind, className }: { kind: StockItemKind, className?: string }) {
  return (
    <span className={cn(pillClasses, "w-full max-w-[84px] text-[13px]", kind === "part" ? "border-dark-gray-badge text-soft-black" : "border-soft-black text-soft-black font-semibold", className)}>
      {kindLabels[kind]}
    </span>
  )
}

export function MovementQuantityPill({ signedQuantity, className }: { signedQuantity: number, className?: string }) {
  const positive = signedQuantity > 0
  return (
    <span className={cn(pillClasses, positive ? "border-green-check-badge text-green-check-badge" : "border-danger-primary text-danger-primary", className)}>
      {positive ? "+" : "−"} {formatShortUnits(Math.abs(signedQuantity))}
    </span>
  )
}
