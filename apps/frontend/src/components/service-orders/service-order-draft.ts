import { z } from "zod"
import { getSession } from "../../services/auth/session"
import { emptyService, toServiceOrderKind, type IdentificationValues, type ServiceValues } from "./service-order-form-schema"

// Rascunho da abertura de OS em sessionStorage: sobrevive ao recarregamento, é isolado por aba e some ao fechá-la,
// o que limita a exposição dos dados do cliente. Guarda apenas ids e textos digitados; as fotos (File) ficam de fora
// porque não são serializáveis e excederiam o limite do storage.
const STORAGE_KEY = "dashos.new-service-order-draft"
const DRAFT_VERSION = 1

const draftSchema = z.object({
  version: z.literal(DRAFT_VERSION),
  userId: z.string(),
  step: z.number().int().min(0).max(2),
  hadPhotos: z.boolean(),
  identification: z.object({
    code: z.string().default(""),
    clientId: z.string(),
    equipmentId: z.string(),
    accessories: z.string(),
  }),
  service: z.object({
    kind: z.string(),
    serviceIds: z.array(z.number().int().positive()),
    deadline: z.string(),
    technicianId: z.string(),
    problem: z.string(),
    notes: z.string(),
  }),
})

export interface ServiceOrderDraft {
  step: number
  hadPhotos: boolean
  identification: IdentificationValues
  service: ServiceValues
}

function currentUserId() {
  const session = getSession()
  return session?.scope === "full" ? session.user.id : null
}

export function readServiceOrderDraft(): ServiceOrderDraft | null {
  const userId = currentUserId()
  if (!userId) return null
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY)
    if (!stored) return null
    const result = draftSchema.safeParse(JSON.parse(stored))
    if (!result.success || result.data.userId !== userId) return null
    const { step, hadPhotos, identification, service } = result.data
    return {
      step,
      hadPhotos,
      identification: { ...identification, photos: [] },
      service: { ...service, kind: toServiceOrderKind(service.kind) ?? emptyService.kind },
    }
  } catch {
    return null
  }
}

export function saveServiceOrderDraft({ step, identification, service }: Omit<ServiceOrderDraft, "hadPhotos">) {
  const userId = currentUserId()
  if (!userId) return
  const { photos, ...identificationFields } = identification
  const draft: z.input<typeof draftSchema> = {
    version: DRAFT_VERSION,
    userId,
    step,
    hadPhotos: photos.length > 0,
    identification: identificationFields,
    service,
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // sem storage disponível o formulário segue funcionando, apenas sem recuperação após recarregar
  }
}

export function clearServiceOrderDraft() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // nada a limpar quando o storage está indisponível
  }
}
