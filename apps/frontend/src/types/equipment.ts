export type EquipmentType = "Celular" | "Notebook" | "Tablet" | "Smartwatch" | (string & {})

export interface EquipmentTypeItem {
  id: number
  descricao: string
}

export interface Equipment {
  id: string
  code: string
  name: string
  type: string
  typeId?: number
  serialOrImei?: string | null
  clientId: string
  clientName?: string
  brand: string
  model: string
  color: string
  active: boolean
}
