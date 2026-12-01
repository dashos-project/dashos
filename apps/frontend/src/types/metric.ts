import type { LucideIcon } from "lucide-react"

export type MetricTone = "danger" | "oil" | "amber" | "gray" | "blue" | "sky" | "green"

export interface MetricItem {
  label: string
  value: string
  valueDescription?: string
  icon: LucideIcon
  iconTone: MetricTone
}
