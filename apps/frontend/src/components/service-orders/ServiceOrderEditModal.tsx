import { Info, LoaderCircle } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import { useClientEquipmentOptions } from "../../hooks/useClientEquipmentOptions"
import { useDiscardGuard } from "../../hooks/useDiscardGuard"
import { useTechnicianOptions } from "../../hooks/useTechnicianOptions"
import { cn } from "../../lib/utils"
import type { ServiceOrderUpdatePayload } from "../../services/service-orders-api"
import type { ServiceOrderDetail } from "../../types/service-order"
import { endOfDayInstant, parseIsoDate, toIsoDate, todayIsoDate } from "../../utils/iso-date"
import { ConfirmDialog } from "../ConfirmDialog"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { DateField, SelectField, TextareaField } from "../ui/form-field"
import { FormModal, FormModalContent } from "../ui/form-modal"
import { equipmentLabel } from "./service-order-fields"
import { emptyItemChanges, hasItemChanges, itemChangesImpact, itemChangesProgress, type ItemChanges, type ItemChangesProgress } from "./service-order-item-changes"
import { ItemChangesImpactSummary, ServiceOrderItemsEditor } from "./ServiceOrderItemsEditor"

const FIELD_IDS = {
  client: "edit-os-client",
  equipment: "edit-os-equipment",
  technician: "edit-os-technician",
  deadline: "edit-os-deadline",
  problem: "edit-os-problem",
  accessories: "edit-os-accessories",
  notes: "edit-os-notes",
} as const

type FieldKey = keyof typeof FIELD_IDS
const FIELD_ORDER: FieldKey[] = ["client", "equipment", "technician", "deadline", "problem", "accessories", "notes"]

const PROBLEM_MIN_LENGTH = 3

export interface ServiceOrderEditDraft {
  // ausentes quando não foram alterados; o prazo é o instante enviado à API
  details?: ServiceOrderUpdatePayload
  technicianId?: string
  deadline?: string | null
  items: ItemChanges
}

interface ServiceOrderEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: ServiceOrderDetail
  pending: boolean
  // serviços e peças só entram na edição quando a OS já tem itens editáveis fora do diagnóstico em elaboração
  showItems: boolean
  onSubmit: (draft: ServiceOrderEditDraft, progress: ItemChangesProgress) => Promise<boolean>
}

type EditErrors = Partial<Record<FieldKey, string>>

// Mesma regra da API: depois de proposta enviada, pagamento ou venda vinculada, o cliente e o equipamento ficam fixos.
function identityLockReason(order: ServiceOrderDetail) {
  if (order.proposals.length > 0) return "a proposta já foi enviada ao cliente"
  if (order.financial.received > 0 || order.financial.payments.length > 0) return "a OS já tem pagamento registrado"
  if (order.sale) return "a OS já tem venda vinculada"
  return null
}

const orderEquipmentLabel = (order: ServiceOrderDetail) => {
  const { equipment } = order
  const name = [equipment.brand, equipment.model].filter(Boolean).join(" ") || equipment.type
  return equipment.serial ? `${name} · ${equipment.serial}` : name
}

// Edição da OS. Nada é gravado até a confirmação; com alterações de serviços e peças, o impacto no valor e no fluxo
// (inclusive a necessidade de nova aprovação do cliente) é revisado antes de gravar.
export function ServiceOrderEditModal({ open, onOpenChange, order, pending, showItems, onSubmit }: ServiceOrderEditModalProps) {
  const initial = {
    clientId: order.client.id,
    equipmentId: order.equipment.id,
    technicianId: order.technician?.id ?? "",
    deadline: order.deadline ? toIsoDate(new Date(order.deadline)) : "",
    problem: order.problem ?? "",
    accessories: order.equipment.accessories ?? "",
    notes: order.internalNotes ?? "",
  }
  const [clientId, setClientId] = useState(initial.clientId)
  const [equipmentId, setEquipmentId] = useState(initial.equipmentId)
  const [technicianId, setTechnicianId] = useState(initial.technicianId)
  const [deadline, setDeadline] = useState(initial.deadline)
  const [problem, setProblem] = useState(initial.problem)
  const [accessories, setAccessories] = useState(initial.accessories)
  const [notes, setNotes] = useState(initial.notes)
  const [changes, setChanges] = useState<ItemChanges>(emptyItemChanges)
  const [drafting, setDrafting] = useState(false)
  const [errors, setErrors] = useState<EditErrors>({})
  const [reviewing, setReviewing] = useState(false)
  const lockReason = identityLockReason(order)
  const technicians = useTechnicianOptions(open)
  const registry = useClientEquipmentOptions(open && !lockReason)
  const showProblem = order.kind === "Orçamento" || Boolean(order.problem)

  const currentClient = { value: order.client.id, label: order.client.name }
  const currentEquipment = { value: order.equipment.id, label: orderEquipmentLabel(order) }
  // o cadastro atual pode ter sido inativado e não aparecer entre as opções
  const withCurrent = (current: { value: string, label: string }, options: { value: string, label: string }[]) =>
    options.some((option) => option.value === current.value) ? options : [current, ...options]
  const clientOptions = lockReason ? [currentClient] : withCurrent(currentClient, registry.clients.map((client) => ({ value: client.id, label: client.name })))
  const equipmentOptions = lockReason
    ? [currentEquipment]
    : (() => {
        const options = registry.equipments.filter((item) => item.clientId === clientId).map((item) => ({ value: item.id, label: equipmentLabel(item) }))
        return clientId === order.client.id ? withCurrent(currentEquipment, options) : options
      })()

  // o técnico atual pode não estar entre as opções (ex.: usuário sem acesso à lista completa de técnicos)
  const technicianOptions = order.technician && !technicians.options.some((option) => option.value === order.technician?.id)
    ? [{ value: order.technician.id, label: order.technician.name }, ...technicians.options]
    : technicians.options

  // após uma sincronização, os valores já gravados passam a ser os iniciais e deixam de ser alterações
  const clientChanged = clientId !== initial.clientId
  const equipmentChanged = equipmentId !== initial.equipmentId
  const problemChanged = problem.trim() !== initial.problem.trim()
  const accessoriesChanged = accessories.trim() !== initial.accessories.trim()
  const notesChanged = notes.trim() !== initial.notes.trim()
  const detailsChanged = clientChanged || equipmentChanged || problemChanged || accessoriesChanged || notesChanged
  const technicianChanged = technicianId !== initial.technicianId
  const deadlineChanged = deadline !== initial.deadline
  const itemsChanged = hasItemChanges(changes)
  const changed = detailsChanged || technicianChanged || deadlineChanged || itemsChanged
  const { guard, dialogProps } = useDiscardGuard(changed || drafting)
  const requestClose = () => guard(() => onOpenChange(false))

  const clearError = (key: FieldKey) => setErrors((current) => ({ ...current, [key]: undefined }))

  const changeClient = (value: string) => {
    if (value === clientId) return
    setClientId(value)
    clearError("client")
    const equipment = registry.equipments.find((item) => item.id === equipmentId)
    const belongsToClient = equipment ? equipment.clientId === value : equipmentId === order.equipment.id && value === order.client.id
    if (!belongsToClient) setEquipmentId(value === order.client.id ? order.equipment.id : "")
  }

  const validate = (): EditErrors => {
    const next: EditErrors = {}
    if ((clientChanged || equipmentChanged) && !equipmentId) next.equipment = "Selecione um equipamento deste cliente."
    if (technicianChanged && !technicianId) next.technician = "Selecione o técnico responsável."
    if (deadlineChanged) {
      if (!deadline) next.deadline = "Informe o prazo de entrega."
      else if (!parseIsoDate(deadline)) next.deadline = "Informe uma data válida."
      else if (deadline < todayIsoDate()) next.deadline = "O prazo deve ser hoje ou uma data futura."
    }
    if (problemChanged && problem.trim().length < PROBLEM_MIN_LENGTH) {
      next.problem = problem.trim() ? `Use ao menos ${PROBLEM_MIN_LENGTH} caracteres.` : "Descreva o problema relatado."
    }
    return next
  }

  const submit = async () => {
    const details: ServiceOrderUpdatePayload = {
      ...(clientChanged ? { clienteId: clientId } : {}),
      ...(clientChanged || equipmentChanged ? { equipamentoId: equipmentId } : {}),
      ...(problemChanged ? { problema: problem.trim() } : {}),
      ...(accessoriesChanged ? { acessorios: accessories.trim() || null } : {}),
      ...(notesChanged ? { observacoes: notes.trim() || null } : {}),
    }
    const draft: ServiceOrderEditDraft = {
      items: changes,
      ...(detailsChanged ? { details } : {}),
      ...(technicianChanged ? { technicianId } : {}),
      ...(deadlineChanged ? { deadline: endOfDayInstant(deadline) } : {}),
    }
    const done = await onSubmit(draft, itemChangesProgress(setChanges))
    setReviewing(false)
    if (done) onOpenChange(false)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || !changed) return
    const next = validate()
    setErrors(next)
    const firstInvalid = FIELD_ORDER.find((key) => next[key])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    if (itemsChanged) setReviewing(true)
    else void submit()
  }

  const impact = itemChangesImpact(order, changes)
  const registryLoading = !lockReason && registry.loading

  return (
    <>
      <FormModal onOpenChange={(next) => { if (!next && !pending) requestClose() }} open={open}>
        <FormModalContent
          closeDisabled={pending}
          description={`Altere os dados da ${order.code}${showItems ? ", inclusive serviços e peças" : ""}. Nada é gravado até a confirmação.`}
          footer={(
            <>
              <button className={secondaryActionClasses} disabled={pending} onClick={requestClose} type="button">Fechar</button>
              <button
                aria-disabled={pending || !changed || undefined}
                className={cn(primaryActionClasses, !changed && "cursor-not-allowed opacity-60")}
                form="edit-os-form"
                type="submit"
              >
                {pending && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />}
                {itemsChanged ? "Revisar alterações" : "Salvar alterações"}
              </button>
            </>
          )}
          title={`Editar ${order.code}`}
        >
          <form className="@container/edit-os flex min-w-0 flex-col gap-6" id="edit-os-form" noValidate onSubmit={handleSubmit}>
            <div className="grid min-w-0 gap-6 @[600px]/edit-os:grid-cols-2">
              <SelectField
                disabled={pending || Boolean(lockReason) || registryLoading}
                error={errors.client || (!lockReason && registry.error) || undefined}
                id={FIELD_IDS.client}
                label="Cliente"
                loading={registryLoading}
                onValueChange={changeClient}
                options={clientOptions}
                placeholder="Selecione o cliente"
                searchPlaceholder="Buscar cliente"
                value={clientId}
              />
              <SelectField
                disabled={pending || Boolean(lockReason) || registryLoading || !clientId}
                error={errors.equipment}
                id={FIELD_IDS.equipment}
                label="Equipamento"
                loading={registryLoading}
                onValueChange={(value) => {
                  setEquipmentId(value)
                  clearError("equipment")
                }}
                options={equipmentOptions}
                placeholder={equipmentOptions.length ? "Selecione o equipamento" : "Nenhum equipamento ativo deste cliente"}
                searchPlaceholder="Buscar equipamento"
                value={equipmentId}
              />
              {lockReason && (
                <p className="m-0 flex items-start gap-2 rounded-lg bg-light-navy-blue-badge px-3 py-2.5 text-[13px] leading-[18px] text-stratus-blue-primary @[600px]/edit-os:col-span-2">
                  <Info aria-hidden="true" className="mt-px flex-none" size={16} />
                  <span>Cliente e equipamento não podem ser trocados porque {lockReason}.</span>
                </p>
              )}
            </div>

            <div className="grid min-w-0 gap-6 @[600px]/edit-os:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <SelectField
                disabled={pending || technicians.loading}
                error={errors.technician || technicians.error || undefined}
                id={FIELD_IDS.technician}
                label="Técnico responsável"
                loading={technicians.loading}
                onValueChange={(value) => {
                  setTechnicianId(value)
                  clearError("technician")
                }}
                options={technicianOptions}
                placeholder="Selecione o técnico"
                value={technicianId}
              />
              <DateField
                disabled={pending}
                error={errors.deadline}
                id={FIELD_IDS.deadline}
                label="Prazo de entrega"
                min={todayIsoDate()}
                onValueChange={(value) => {
                  setDeadline(value)
                  clearError("deadline")
                }}
                value={deadline}
              />
            </div>

            {showProblem && (
              <TextareaField
                controlClassName="min-h-24"
                disabled={pending}
                error={errors.problem}
                id={FIELD_IDS.problem}
                label="Descrição do problema"
                maxLength={5000}
                onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
                  setProblem(event.target.value)
                  clearError("problem")
                }}
                placeholder="Digite o relato do problema"
                rows={3}
                value={problem}
              />
            )}
            <TextareaField
              controlClassName="min-h-16"
              disabled={pending}
              id={FIELD_IDS.accessories}
              label="Acessórios (opcional)"
              maxLength={500}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setAccessories(event.target.value)}
              placeholder="Ex.: capa; carregador; cabo..."
              rows={2}
              value={accessories}
            />
            <TextareaField
              controlClassName="min-h-24"
              disabled={pending}
              id={FIELD_IDS.notes}
              label="Observações internas (opcional)"
              maxLength={5000}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setNotes(event.target.value)}
              placeholder="Digite observações internas"
              rows={3}
              value={notes}
            />
          </form>

          {showItems && (
            <ServiceOrderItemsEditor
              changes={changes}
              onChange={setChanges}
              onDraftingChange={setDrafting}
              open={open}
              order={order}
              pending={pending}
            />
          )}
        </FormModalContent>
      </FormModal>
      <DiscardChangesDialog {...dialogProps} />

      <ConfirmDialog
        confirmLabel="Salvar alterações"
        description={<ItemChangesImpactSummary impact={impact} order={order} />}
        onCancel={() => setReviewing(false)}
        onConfirm={() => void submit()}
        open={reviewing}
        pending={pending}
        pendingLabel="Gravando…"
        title={impact.requiresApproval ? "Alterar o escopo aprovado?" : "Confirmar alterações?"}
      />
    </>
  )
}
