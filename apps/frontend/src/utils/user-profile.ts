const profileLabels: Record<string, string> = {
  Admin: "Administrador",
  Tecnico: "Técnico",
  Atendente: "Atendente",
}

// Perfis que registram e conferem pagamentos; espelha PERFIS_PAGAMENTO da API, que revalida a permissão.
// "Atendente" ainda não está cadastrado: até lá, somente o Admin opera pagamentos.
export const PAYMENT_PROFILES: readonly string[] = ["Admin", "Atendente"]

export function profileLabel(profileName: string) {
  return profileLabels[profileName] ?? profileName
}

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
  return `${first}${last}`.toUpperCase()
}

// Somente apresentação: primeiro nome e último sobrenome (ex.: "Ana Karoliny Silva Santos" → "Ana Santos").
export function shortNameOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 2) return parts.join(" ")
  return `${parts[0]} ${parts[parts.length - 1]}`
}
