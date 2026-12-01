export type UserRole = "Administrador" | "Técnico"

export interface User {
  id: string
  name: string
  role: UserRole | null
  profileName: string
  phone: string | null
  email: string
  active: boolean
}
