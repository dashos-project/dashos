import { CircleAlert, LoaderCircle, Plus } from "lucide-react"
import { useState, type FormEvent } from "react"
import { useActiveParts } from "../../hooks/useActiveParts"
import { useActiveServices } from "../../hooks/useActiveServices"
import { useDiscardGuard } from "../../hooks/useDiscardGuard"
import { useTechnicianOptions } from "../../hooks/useTechnicianOptions"
import { cn } from "../../lib/utils"
import type { Service } from "../../types/service"
import type { PartOption } from "../../types/part"
import type { ServiceOrderDetail, ServiceOrderDetailPart, ServiceOrderDetailService } from "../../types/service-order"
import { formatCurrency } from "../../utils/format-currency"
import { endOfDayInstant, parseIsoDate, toIsoDate, todayIsoDate } from "../../utils/iso-date"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { EditRecordDialog } from "../EditRecordDialog"
import { NewServiceForm } from "../services/NewServiceForm"
import { primaryActionClasses, quickCreateButtonClasses, secondaryActionClasses } from "../ui/form-actions"
import { DateField, SelectField, TextareaField, TextField } from "../ui/form-field"
import { FormModal, FormModalContent } from "../ui/form-modal"
import { restorePartPayload, type NewPartItem } from "./service-order-item-changes"
import { nextPartQuantity, partQuantityLimit, stockShortageMessage, stockShortages } from "./service-order-stock"
import { SelectedServicesList } from "./SelectedServicesList"

const REPORT_MAX_LENGTH = 10_000
const NOTES_MAX_LENGTH = 10_000
const MONEY = /^\d+(?:[.,]\d{1,2})?$/
const SERVICE_FIELD_ID = "diagnosis-service"
const PART_FIELD_ID = "diagnosis-part"
const MAX_PART_QUANTITY = 1000

export interface AddServicePayload {
  tipoServicoId: number
  quantidade: number
  valorUni?: number
}

// Serviço escolhido no modal; só é gravado na OS quando o usuário confirma o diagnóstico.
export interface PendingDiagnosisService {
  key: string
  name: string
  price: number
  payload: AddServicePayload
}

export interface DiagnosisDraft {
  report: string
  technicalNotes: string | null
  services: PendingDiagnosisService[]
  removedServices: ServiceOrderDetailService[]
  // linhas de peça gravadas que saem da OS; a troca de quantidade de uma peça gravada é feita por remoção seguida de
  // nova inclusão (a API não altera a quantidade de uma linha), por isso ela aparece aqui e em `parts`
  removedParts: ServiceOrderDetailPart[]
  parts: NewPartItem[]
  // ausentes quando não foram alterados; o prazo é o instante enviado à API
  deadline?: string | null
  technicianId?: string
}

// Avisa o modal sobre cada etapa já gravada, para que uma nova tentativa após falha não a repita.
export interface DiagnosisProgress {
  onServiceSaved: (key: string) => void
  onServiceRemoved: (itemId: string) => void
  onPartRemoved: (lineId: string) => void
  onPartSaved: (key: string) => void
}

interface ServiceOrderDiagnosisModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: ServiceOrderDetail
  // "edit": diagnóstico já registrado. Nos dois modos nada é gravado até a confirmação.
  mode: "create" | "edit"
  pending: boolean
  onSubmit: (draft: DiagnosisDraft, progress: DiagnosisProgress) => Promise<boolean>
}

interface ServiceItem {
  id: string
  name: string
  price: number
  saved: ServiceOrderDetailService | null
}

// Peça escolhida no diagnóstico: entra sem cobrança (o técnico só define o que será usado na execução) e guarda o
// preço de venda cadastrado apenas como referência na lista.
type DiagnosisPart = NewPartItem & { referencePrice: number | null }

interface PartItem {
  id: string
  partId: string
  name: string
  quantity: number
  price: number | null
  saved: ServiceOrderDetailPart | null
}

interface DiagnosisErrors {
  technician?: string
  deadline?: string
  report?: string
  parts?: string
}

function parseMoney(value: string) {
  const normalized = value.trim()
  return MONEY.test(normalized) ? Number(normalized.replace(",", ".")) : null
}

// Peça cobrada (registrada antes desta regra) mostra o valor cobrado; sem cobrança, o preço de venda cadastrado.
function savedPartReferencePrice(part: ServiceOrderDetailPart) {
  return part.charged ? part.unitPrice : part.registeredPrice
}

function newDiagnosisPart(part: PartOption): DiagnosisPart {
  return {
    key: `part-${part.id}`,
    partId: part.id,
    name: part.name,
    quantity: 1,
    charged: false,
    unitPrice: 0,
    justification: null,
    referencePrice: part.salePrice,
    payload: { pecaId: part.id, quantidade: 1, cobrar: false },
  }
}

// Nova quantidade de uma peça já gravada: a linha é removida e incluída de novo, mantendo a cobrança registrada.
function requantifiedPart(part: ServiceOrderDetailPart, quantity: number): DiagnosisPart {
  return {
    key: `requantity-${part.id}`,
    partId: part.partId,
    name: part.name,
    quantity,
    charged: part.charged,
    unitPrice: part.unitPrice,
    justification: part.justification,
    referencePrice: savedPartReferencePrice(part),
    payload: { ...restorePartPayload(part), quantidade: quantity },
  }
}

export function ServiceOrderDiagnosisModal({
  open,
  onOpenChange,
  order,
  mode,
  pending,
  onSubmit,
}: ServiceOrderDiagnosisModalProps) {
  const { diagnosis } = order
  const creating = mode === "create"
  const initialDeadline = order.deadline ? toIsoDate(new Date(order.deadline)) : ""
  const initialTechnicianId = order.technician?.id ?? ""
  const [technicianId, setTechnicianId] = useState(initialTechnicianId)
  const [deadline, setDeadline] = useState(initialDeadline)
  const [report, setReport] = useState(diagnosis.report ?? "")
  const [technicalNotes, setTechnicalNotes] = useState(diagnosis.technicalNotes ?? "")
  const [removedServiceIds, setRemovedServiceIds] = useState<ReadonlySet<string>>(() => new Set())
  const [errors, setErrors] = useState<DiagnosisErrors>({})
  const [pendingServices, setPendingServices] = useState<PendingDiagnosisService[]>([])
  const [awaitingPrice, setAwaitingPrice] = useState<Service | null>(null)
  const [servicePrice, setServicePrice] = useState("")
  const [serviceError, setServiceError] = useState("")
  const [selectedParts, setSelectedParts] = useState<DiagnosisPart[]>([])
  const [removedPartIds, setRemovedPartIds] = useState<ReadonlySet<string>>(() => new Set())
  const [partQuantities, setPartQuantities] = useState<ReadonlyMap<string, number>>(() => new Map())
  const [partError, setPartError] = useState("")
  const [quickCreate, setQuickCreate] = useState<{ initialName: string } | null>(null)
  const [quickCreateDirty, setQuickCreateDirty] = useState(false)
  // Depois do envio da proposta, as alterações de itens passam pela edição da OS, que pede a decisão de cobrança e
  // mostra o impacto (proposta substituída ou nova aprovação) antes de gravar; aqui ficam só os dados do diagnóstico.
  const proposalSent = order.proposals.length > 0
  const itemsEditable = diagnosis.itemsEditable && !diagnosis.scopeLocked && !proposalSent
  const catalog = useActiveServices(open && itemsEditable)
  const partCatalog = useActiveParts(open && itemsEditable)
  const technicians = useTechnicianOptions(open)

  // o técnico atual pode não estar entre as opções (ex.: usuário sem acesso à lista completa de técnicos)
  const technicianOptions = order.technician && !technicians.options.some((option) => option.value === order.technician?.id)
    ? [{ value: order.technician.id, label: order.technician.name }, ...technicians.options]
    : technicians.options

  const deadlineChanged = deadline !== initialDeadline
  const technicianChanged = technicianId !== initialTechnicianId
  // após uma sincronização, um item já removido pela API deixa de existir e sai das pendências naturalmente
  const removedServices = diagnosis.services.filter((item) => removedServiceIds.has(item.id))
  const keptServices = diagnosis.services.filter((item) => !removedServiceIds.has(item.id))
  const trimmedNotes = technicalNotes.trim()
  const dirty = report.trim() !== (diagnosis.report ?? "").trim()
    || trimmedNotes !== (diagnosis.technicalNotes ?? "")
    || removedServices.length > 0
    || deadlineChanged
    || technicianChanged
    || pendingServices.length > 0
    || awaitingPrice !== null
    || selectedParts.length > 0
    || removedPartIds.size > 0
    || partQuantities.size > 0
  const { guard, dialogProps } = useDiscardGuard(dirty)
  const quickCreateGuard = useDiscardGuard(quickCreateDirty)
  const requestClose = () => guard(() => onOpenChange(false))

  // A API recusa o mesmo tipo de serviço duas vezes na OS. Um serviço removido pode voltar: as remoções são gravadas
  // antes das inclusões.
  const usedServiceIds = new Set([...keptServices.map((item) => item.serviceTypeId), ...pendingServices.map((item) => item.payload.tipoServicoId)])
  const serviceOptions = catalog.services
    .filter((item) => !usedServiceIds.has(item.id))
    .map((item) => ({ value: String(item.id), label: item.basePrice === null ? item.name : `${item.name} — ${formatCurrency(item.basePrice)}` }))

  const includeService = (service: Service, price?: number) => {
    const payload: AddServicePayload = { tipoServicoId: service.id, quantidade: 1, ...(price !== undefined ? { valorUni: price } : {}) }
    setPendingServices((current) => [...current, { key: `pending-${service.id}`, name: service.name, price: price ?? service.basePrice ?? 0, payload }])
  }

  // Serviço com preço base entra na lista ao ser selecionado; sem preço base, a API exige o valor do item.
  const selectService = (service: Service) => {
    setServiceError("")
    setServicePrice("")
    if (usedServiceIds.has(service.id)) {
      setAwaitingPrice(null)
      setServiceError(`O serviço “${service.name}” já está na lista.`)
      return
    }
    if (service.basePrice === null) {
      setAwaitingPrice(service)
      return
    }
    setAwaitingPrice(null)
    includeService(service)
  }

  const confirmPrice = () => {
    if (!awaitingPrice) return
    const price = parseMoney(servicePrice)
    if (price === null) {
      setServiceError("Informe o valor do serviço (ex.: 150,00).")
      return
    }
    setServiceError("")
    includeService(awaitingPrice, price)
    setAwaitingPrice(null)
    setServicePrice("")
  }

  const removeService = (item: ServiceItem) => {
    if (item.saved) {
      const savedId = item.saved.id
      setRemovedServiceIds((current) => new Set(current).add(savedId))
    } else {
      setPendingServices((current) => current.filter((pendingItem) => pendingItem.key !== item.id))
    }
  }

  // Antes do envio da proposta as peças só indicam o que será usado na execução: entram sem cobrança e podem ser
  // incluídas, removidas e ter a quantidade alterada livremente, sem afetar o orçamento.
  const keptParts = diagnosis.parts.filter((part) => !removedPartIds.has(part.id))
  const usedPartIds = new Set([...keptParts.map((part) => part.partId), ...selectedParts.map((part) => part.partId)])
  const partOptions = partCatalog.parts
    .filter((part) => !usedPartIds.has(part.id))
    .map((part) => ({ value: part.id, label: [part.code, part.name].filter(Boolean).join(" · ") }))

  const selectPart = (part: PartOption) => {
    if (usedPartIds.has(part.id)) {
      setPartError(`A peça “${part.name}” já está na lista. Ajuste a quantidade na linha atual.`)
      return
    }
    setPartError("")
    setErrors((current) => ({ ...current, parts: undefined }))
    setSelectedParts((current) => [...current, newDiagnosisPart(part)])
  }

  const partLimit = (item: PartItem) => partQuantityLimit(partCatalog.stock.get(item.partId), MAX_PART_QUANTITY)

  const changePartQuantity = (item: PartItem, quantity: number) => {
    const next = nextPartQuantity(item.quantity, quantity, partLimit(item))
    if (next === item.quantity) return
    const { saved } = item
    if (saved) {
      setPartQuantities((current) => {
        const updated = new Map(current)
        if (next === saved.quantity) updated.delete(saved.id)
        else updated.set(saved.id, next)
        return updated
      })
      return
    }
    setSelectedParts((current) => current.map((part) => (
      part.key === item.id ? { ...part, quantity: next, payload: { ...part.payload, quantidade: next } } : part
    )))
  }

  const removePart = (item: PartItem) => {
    setPartError("")
    const { saved } = item
    if (!saved) {
      setSelectedParts((current) => current.filter((part) => part.key !== item.id))
      return
    }
    setRemovedPartIds((current) => new Set(current).add(saved.id))
    setPartQuantities((current) => {
      const updated = new Map(current)
      updated.delete(saved.id)
      return updated
    })
  }

  const closeQuickCreate = () => {
    setQuickCreate(null)
    setQuickCreateDirty(false)
  }

  const validate = (trimmedReport: string): DiagnosisErrors => {
    const next: DiagnosisErrors = {}
    if (!technicianId) next.technician = "Selecione o técnico responsável."
    if (deadlineChanged) {
      if (!deadline) next.deadline = "Informe o prazo de entrega."
      else if (!parseIsoDate(deadline)) next.deadline = "Informe uma data válida."
      else if (deadline < todayIsoDate()) next.deadline = "O prazo deve ser hoje ou uma data futura."
    }
    if (trimmedReport.length < 3) next.report = "Descreva o laudo técnico (mín. 3 caracteres)."
    return next
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = report.trim()
    const next = validate(trimmed)
    setErrors(next)
    const firstInvalid = next.technician ? "diagnosis-technician" : next.deadline ? "diagnosis-deadline" : next.report ? "diagnosis-report" : null
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }
    if (itemsEditable && partItems.length > 0 && (shortages.length > 0 || partCatalog.loading || partCatalog.error)) {
      if (shortages.length === 0) setErrors({ parts: "Não foi possível confirmar o estoque das peças. Tente novamente em instantes." })
      document.getElementById(PART_FIELD_ID)?.focus()
      return
    }
    const requantified = new Map(keptParts.flatMap((part) => {
      const quantity = partQuantities.get(part.id)
      return quantity === undefined ? [] : [[part.id, requantifiedPart(part, quantity)] as const]
    }))
    const draft: DiagnosisDraft = {
      report: trimmed,
      technicalNotes: trimmedNotes || null,
      services: pendingServices,
      removedServices,
      removedParts: diagnosis.parts.filter((part) => removedPartIds.has(part.id) || requantified.has(part.id)),
      parts: [...selectedParts, ...requantified.values()],
      ...(deadlineChanged ? { deadline: endOfDayInstant(deadline) } : {}),
      ...(technicianChanged ? { technicianId } : {}),
    }
    const done = await onSubmit(draft, {
      onServiceSaved: (key) => setPendingServices((current) => current.filter((item) => item.key !== key)),
      onServiceRemoved: (itemId) => setRemovedServiceIds((current) => {
        const next = new Set(current)
        next.delete(itemId)
        return next
      }),
      // A linha removida continua oculta até a sincronização, quando deixa de existir. Na troca de quantidade, a nova
      // inclusão passa a ser uma pendência própria, para que uma nova tentativa não remova a linha de novo.
      onPartRemoved: (lineId) => {
        setRemovedPartIds((current) => new Set(current).add(lineId))
        const item = requantified.get(lineId)
        if (!item) return
        setPartQuantities((current) => {
          const updated = new Map(current)
          updated.delete(lineId)
          return updated
        })
        setSelectedParts((current) => [...current, item])
      },
      onPartSaved: (key) => setSelectedParts((current) => current.filter((item) => item.key !== key)),
    })
    if (done) onOpenChange(false)
  }

  // Soma os serviços mantidos e os pendentes; o valor oficial é recalculado pela API ao salvar.
  const servicesTotal = keptServices.reduce((sum, item) => sum + item.total, 0) + pendingServices.reduce((sum, item) => sum + item.price, 0)
  const serviceItems: ServiceItem[] = [
    ...keptServices.map((item) => ({ id: item.id, name: item.name, price: item.total, saved: item })),
    ...pendingServices.map((item) => ({ id: item.key, name: item.name, price: item.price, saved: null })),
  ]
  const partItems: PartItem[] = [
    ...keptParts.map((part) => {
      const quantity = partQuantities.get(part.id) ?? part.quantity
      const unit = savedPartReferencePrice(part)
      return { id: part.id, partId: part.partId, name: part.name, quantity, price: unit === null ? null : unit * quantity, saved: part }
    }),
    ...selectedParts.map((part) => ({
      id: part.key,
      partId: part.partId,
      name: part.name,
      quantity: part.quantity,
      price: part.referencePrice === null ? null : part.referencePrice * part.quantity,
      saved: null,
    })),
  ]
  // o diagnóstico só pode ser registrado se o estoque atual atende às peças definidas pelo técnico
  const shortages = itemsEditable ? stockShortages(partItems, partCatalog.stock) : []
  const shortageIds = new Set(shortages.map((item) => item.partId))
  const stockMeta = (item: PartItem) => {
    const available = partCatalog.stock.get(item.partId)
    if (available === undefined) return null
    return (
      <span className={cn("text-xs leading-4 font-medium", shortageIds.has(item.partId) ? "text-danger-primary" : "text-green-check-badge")}>
        {available} uni. no estoque
      </span>
    )
  }

  return (
    <>
      <FormModal onOpenChange={(next) => { if (!next && !pending) requestClose() }} open={open}>
        <FormModalContent
          closeDisabled={pending}
          description={`Registre o técnico, o prazo de entrega, o laudo técnico e os serviços do orçamento da ${order.code}.`}
          footer={(
            <>
              <button className={secondaryActionClasses} disabled={pending} onClick={requestClose} type="button">
                Fechar
              </button>
              <button aria-disabled={pending || undefined} className={primaryActionClasses} form="diagnosis-form" type="submit">
                {pending && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />}
                {creating ? "Criar diagnóstico" : "Salvar diagnóstico"}
              </button>
            </>
          )}
          title="Diagnóstico"
        >
          <form className="@container/diagnosis flex min-w-0 flex-col gap-6" id="diagnosis-form" noValidate onSubmit={(event) => { if (!pending) void handleSubmit(event) }}>
            <div className="grid min-w-0 gap-6 @[600px]/diagnosis:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <SelectField
                disabled={pending || technicians.loading}
                error={errors.technician || technicians.error || undefined}
                id="diagnosis-technician"
                label="Técnico"
                loading={technicians.loading}
                onValueChange={(value) => {
                  setTechnicianId(value)
                  setErrors((current) => ({ ...current, technician: undefined }))
                }}
                options={technicianOptions}
                placeholder="Selecione o técnico"
                required
                value={technicianId}
              />
              <DateField
                disabled={pending}
                error={errors.deadline}
                id="diagnosis-deadline"
                label="Prazo de entrega"
                min={todayIsoDate()}
                onValueChange={(value) => {
                  setDeadline(value)
                  setErrors((current) => ({ ...current, deadline: undefined }))
                }}
                value={deadline}
              />
            </div>

            <TextareaField
              disabled={pending}
              error={errors.report}
              id="diagnosis-report"
              label="Laudo técnico"
              maxLength={REPORT_MAX_LENGTH}
              onChange={(event) => {
                setReport(event.target.value)
                setErrors((current) => ({ ...current, report: undefined }))
              }}
              placeholder="Digite o laudo do diagnóstico"
              required
              value={report}
            />

            <TextareaField
              disabled={pending}
              id="diagnosis-technical-notes"
              label="Observações técnicas (opcional)"
              maxLength={NOTES_MAX_LENGTH}
              onChange={(event) => setTechnicalNotes(event.target.value)}
              placeholder="Anotações internas do diagnóstico, não exibidas ao cliente"
              value={technicalNotes}
            />
          </form>

          <section aria-labelledby="diagnosis-services-title" className="flex min-w-0 flex-col gap-3">
            <h3 className="sr-only" id="diagnosis-services-title">Serviços do orçamento</h3>
            {itemsEditable ? (
              <>
                <SelectField
                  action={(
                    <button
                      aria-label="Cadastrar novo serviço"
                      className={quickCreateButtonClasses}
                      disabled={pending}
                      onClick={() => setQuickCreate({ initialName: "" })}
                      title="Cadastrar novo serviço"
                      type="button"
                    >
                      <Plus aria-hidden="true" size={16} strokeWidth={2} />
                    </button>
                  )}
                  create={{ noun: "serviço", onCreate: (query) => setQuickCreate({ initialName: query }) }}
                  disabled={pending || catalog.loading}
                  error={(awaitingPrice ? undefined : serviceError) || catalog.error || undefined}
                  id={SERVICE_FIELD_ID}
                  label="Serviço"
                  loading={catalog.loading}
                  onValueChange={(value) => {
                    const service = catalog.services.find((item) => String(item.id) === value)
                    if (service) selectService(service)
                  }}
                  options={serviceOptions}
                  placeholder={serviceItems.length > 0 ? "Adicionar outro serviço" : "Selecione"}
                  searchPlaceholder="Buscar serviço"
                  value={awaitingPrice ? String(awaitingPrice.id) : ""}
                />
                {awaitingPrice && (
                  <div className="flex min-w-0 flex-col gap-3 min-[640px]:flex-row min-[640px]:items-end">
                    <TextField
                      className="min-w-0 flex-1"
                      disabled={pending}
                      error={serviceError || undefined}
                      id="diagnosis-service-price"
                      inputMode="decimal"
                      label={`Valor de “${awaitingPrice.name}” (R$)`}
                      onChange={(event) => {
                        setServicePrice(event.target.value)
                        if (serviceError) setServiceError("")
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return
                        event.preventDefault()
                        confirmPrice()
                      }}
                      placeholder="0,00"
                      value={servicePrice}
                    />
                    <button className={cn(secondaryActionClasses, "max-[639px]:self-end max-[479px]:w-full")} disabled={pending} onClick={confirmPrice} type="button">
                      Incluir serviço
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="m-0 text-sm font-semibold text-soft-black">Serviços</p>
            )}
            {serviceItems.length > 0 && (
              <SelectedServicesList
                label="Serviços da OS"
                onRemove={itemsEditable ? removeService : undefined}
                price={(item) => item.price}
                removeDisabled={pending}
                services={serviceItems}
                total={{ label: "Total de serviços", value: servicesTotal }}
              />
            )}
            {(diagnosis.scopeLocked || proposalSent) && (
              <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge">
                {diagnosis.scopeLocked ? "O orçamento já foi aprovado" : "A proposta já foi enviada ao cliente"}: para incluir ou remover serviços e peças, use “Editar OS”, que mostra o impacto da alteração.
              </p>
            )}
          </section>

          <section aria-labelledby="diagnosis-parts-title" className="flex min-w-0 flex-col gap-3">
            <h3 className="sr-only" id="diagnosis-parts-title">Peças</h3>
            {itemsEditable ? (
              <SelectField
                disabled={pending || partCatalog.loading}
                error={partError || errors.parts || partCatalog.error || undefined}
                id={PART_FIELD_ID}
                label="Peça"
                loading={partCatalog.loading}
                onValueChange={(value) => {
                  const part = partCatalog.parts.find((item) => item.id === value)
                  if (part) selectPart(part)
                }}
                options={partOptions}
                placeholder={partItems.length > 0 ? "Adicionar outra peça" : "Selecione uma peça"}
                searchPlaceholder="Buscar peça"
                value=""
              />
            ) : (
              <p className="m-0 text-sm font-semibold text-soft-black">Peças</p>
            )}
            {partItems.length > 0 && (itemsEditable ? (
              <SelectedServicesList
                label="Peças da OS"
                missingPriceLabel="Sem preço cadastrado"
                meta={stockMeta}
                onRemove={removePart}
                price={(item) => item.price}
                quantity={{ value: (item) => item.quantity, onChange: changePartQuantity, max: partLimit, disabled: pending }}
                removeDisabled={pending}
                removeTitle="Remover peça"
                services={partItems}
              />
            ) : (
              <SelectedServicesList
                label="Peças da OS"
                missingPriceLabel="Sem preço cadastrado"
                price={(item) => item.price}
                services={partItems.map((item) => ({ ...item, name: `${item.name} (${item.quantity}x)` }))}
              />
            ))}
            <p aria-live="polite" className={shortages.length > 0 ? "m-0 flex items-start gap-2 rounded-lg bg-light-danger px-3 py-2 text-[13px] leading-[18px] text-danger-primary" : "sr-only"}>
              {shortages.length > 0 && (
                <>
                  <CircleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" strokeWidth={2} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {stockShortageMessage(shortages)} Ajuste a quantidade ou remova a peça para {creating ? "criar" : "salvar"} o diagnóstico.
                  </span>
                </>
              )}
            </p>
          </section>
        </FormModalContent>
      </FormModal>
      <DiscardChangesDialog {...dialogProps} />

      <EditRecordDialog
        onClose={() => quickCreateGuard.guard(closeQuickCreate)}
        open={quickCreate !== null}
        returnFocusTo={SERVICE_FIELD_ID}
        title="Novo serviço"
        titleId="quick-service-title"
      >
        {quickCreate && (
          <NewServiceForm
            quickCreate={{
              initialName: quickCreate.initialName,
              onCancel: () => quickCreateGuard.guard(closeQuickCreate),
              onDirtyChange: setQuickCreateDirty,
              onCreated: (service) => {
                closeQuickCreate()
                if (!service.active) return
                catalog.add(service)
                selectService(service)
              },
            }}
          />
        )}
      </EditRecordDialog>
      <DiscardChangesDialog {...quickCreateGuard.dialogProps} />
    </>
  )
}
