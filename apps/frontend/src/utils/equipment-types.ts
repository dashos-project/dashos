import type { EquipmentType } from "../types/equipment"

export const EQUIPMENT_TYPE_ORDER = ["Notebook", "Celular", "Tablet", "Smartwatch"] as const satisfies readonly EquipmentType[]

const MAX_VISIBLE_TYPES = 2

export type EquipmentTypeSummary =
  | { kind: "empty" }
  | { kind: "all", types: EquipmentType[] }
  | { kind: "partial", types: EquipmentType[], visible: EquipmentType[], hiddenCount: number }

export function sortEquipmentTypes(types: readonly EquipmentType[]) {
  const known = EQUIPMENT_TYPE_ORDER.filter((type) => types.some((t) => t === type))
  const unknown = types.filter((type) => !EQUIPMENT_TYPE_ORDER.some((t) => t === type)).slice().sort((a, b) => a.localeCompare(b, "pt-BR"))
  return [...known, ...unknown]
}

export function summarizeEquipmentTypes(types: readonly EquipmentType[]): EquipmentTypeSummary {
  const sorted = sortEquipmentTypes(types)
  if (sorted.length === 0) return { kind: "empty" }
  if (sorted.length === EQUIPMENT_TYPE_ORDER.length && sorted.every((t, i) => t === EQUIPMENT_TYPE_ORDER[i])) {
    return { kind: "all", types: sorted }
  }

  const visible = sorted.slice(0, MAX_VISIBLE_TYPES)
  return { kind: "partial", types: sorted, visible, hiddenCount: sorted.length - visible.length }
}
