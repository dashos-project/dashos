import { ArrowLeft, ArrowRight, CircleAlert, LoaderCircle, Plus } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { Link, useBlocker, useNavigate } from "react-router"
import { useEquipmentOpenOrder } from "../../hooks/useEquipmentOpenOrder"
import { useServiceOrderLookups } from "../../hooks/useServiceOrderLookups"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { ConflictError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import { getSession } from "../../services/auth/session"
import { useCanHandlePayments } from "../../hooks/useSession"
import { toPaymentRequestBody } from "../../services/payment-request"
import { createServiceOrder, getNextServiceOrderCode } from "../../services/service-orders-api"
import type { PaymentSubmission } from "../../types/payment"
import { mapApiFieldErrors, mapConflictFieldError } from "../../utils/api-field-errors"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { primaryActionClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection } from "../ui/form-field"
import { formCardClasses, formFieldsPanelClasses, formScrollbarClasses } from "../ui/form-layout"
import { StepProgress } from "../ui/step-progress"
import { clearServiceOrderDraft, readServiceOrderDraft, saveServiceOrderDraft, type ServiceOrderDraft } from "./service-order-draft"
import {
  emptyIdentification,
  emptyService,
  identificationApiFields,
  identificationFields,
  identificationSchema,
  serviceApiFields,
  serviceFields,
  serviceSchema,
  toCreateServiceOrderPayload,
  type IdentificationField,
  type ServiceField,
} from "./service-order-form-schema"
import { ServiceOrderEditDialog, type EditableStep } from "./ServiceOrderEditDialog"
import { ENTRY_SECTION_ID, entryTotal } from "./service-order-entry"
import { ServiceOrderEntrySection } from "./ServiceOrderEntrySection"
import { identificationFieldId, selectedServices, selectedServicesTotal, serviceFieldId } from "./service-order-fields"
import { ServiceOrderIdentificationFields } from "./ServiceOrderIdentificationFields"
import { ServiceOrderQuickCreate, type QuickCreateRequest } from "./ServiceOrderQuickCreate"
import { ServiceOrderReview } from "./ServiceOrderReview"
import { ServiceOrderServiceFields } from "./ServiceOrderServiceFields"

const stepLabels = ["Identificação", "Serviço", "Revisão"]
const sectionIds = ["service-order-identification", "service-order-service", "service-order-review"]
const REVIEW_STEP = 2

// mesma rolagem interna dos demais formulários: no desktop a página fica fixa e só o conteúdo da etapa rola
const stepScrollClasses = cn(formScrollbarClasses, "min-[1280px]:min-h-0 min-[1280px]:overflow-y-auto min-[1280px]:overscroll-contain")

// mensagens de regra de negócio da API (404/409/422) são próprias para o usuário; as demais usam o texto padrão do erro
const DOMAIN_ERROR_STATUSES = new Set([404, 409, 422])

const API_FIELD_ERROR = "A API não aceitou este valor. Revise o campo."

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function submitErrorMessage(error: ApiError) {
  if (error.serverMessage && error.status !== null && DOMAIN_ERROR_STATUSES.has(error.status)) return error.serverMessage
  return error.message
}

// a etapa salva só é retomada se as anteriores continuam válidas (ex.: um prazo que deixou de ser futuro volta para Serviço)
function resumableStep(draft: ServiceOrderDraft) {
  if (!identificationSchema.safeParse(draft.identification).success) return 0
  if (!serviceSchema.safeParse(draft.service).success) return Math.min(draft.step, 1)
  return draft.step
}

export function NewServiceOrderForm() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const lookups = useServiceOrderLookups()
  const [restoredDraft] = useState(readServiceOrderDraft)
  const [suggestedCode, setSuggestedCode] = useState<string>()
  const initialIdentification = useMemo(() => ({ ...emptyIdentification, code: suggestedCode ?? "" }), [suggestedCode])
  const identification = useZodForm(identificationSchema, initialIdentification, restoredDraft?.identification)
  const { setValue: setIdentificationValue } = identification
  const codeEditedRef = useRef(Boolean(restoredDraft?.identification.code))
  const service = useZodForm(serviceSchema, emptyService, restoredDraft?.service)
  const [step, setStep] = useState(() => (restoredDraft ? resumableStep(restoredDraft) : 0))
  // fica no formulário, e não na etapa, para o resultado sobreviver à navegação entre etapas
  const equipmentOpenOrder = useEquipmentOpenOrder(identification.values.equipmentId)
  const equipmentInUse = equipmentOpenOrder.status === "in-use"
  const [editingStep, setEditingStep] = useState<EditableStep | null>(null)
  const [quickCreate, setQuickCreate] = useState<QuickCreateRequest | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const submittingRef = useRef(false)
  const [entry, setEntry] = useState<PaymentSubmission | null>(null)
  const canHandlePayments = useCanHandlePayments()
  const hasChanges = identification.isDirty || service.isDirty || entry !== null
  // A entrada só existe na OS de Serviço, cujos valores já são conhecidos na abertura; no Orçamento o valor do
  // reparo depende do diagnóstico e da aprovação. A entrada informada é ignorada se o tipo mudar para Orçamento.
  const servicesTotal = selectedServicesTotal(selectedServices(service.values.serviceIds, lookups.services))
  const entryAvailable = canHandlePayments && service.values.kind === "Serviço" && service.values.serviceIds.length > 0
  const activeEntry = entryAvailable ? entry : null
  // logout e sessão expirada encerram a tela sem perguntar; após a criação a OS já está salva
  const leaveBlocker = useBlocker(({ currentLocation, nextLocation }) => (
    hasChanges && !submittingRef.current && getSession() !== null && currentLocation.pathname !== nextLocation.pathname
  ))

  useEffect(() => {
    const controller = new AbortController()
    getNextServiceOrderCode(controller.signal)
      .then((code) => {
        setSuggestedCode(code)
        if (!codeEditedRef.current) setIdentificationValue("code", code)
      })
      .catch(() => {
        // sem sugestão o campo fica vazio e a API atribui o código ao criar
      })
    return () => controller.abort()
  }, [setIdentificationValue])

  const photosNoticeShownRef = useRef(false)
  useEffect(() => {
    if (!restoredDraft?.hadPhotos || photosNoticeShownRef.current) return
    photosNoticeShownRef.current = true
    toast({
      variant: "info",
      title: "Preenchimento recuperado",
      description: "As fotos anexadas não são mantidas ao recarregar a página. Anexe-as novamente, se necessário.",
    })
  }, [restoredDraft, toast])

  useEffect(() => {
    if (submittingRef.current) return
    // a sugestão não é guardada: ao retomar o rascunho, vale a sugestão atual da API
    const { code } = identification.values
    const draftIdentification = { ...identification.values, code: code === suggestedCode ? "" : code }
    if (hasChanges) saveServiceOrderDraft({ step, identification: draftIdentification, service: service.values })
    else clearServiceOrderDraft()
  }, [hasChanges, identification.values, service.values, step, suggestedCode])

  // Recarregar a página não desmonta o formulário; qualquer outra saída (OS criada, descarte confirmado, saída sem
  // alterações, logout) encerra o preenchimento e o rascunho não deve reaparecer numa nova OS.
  useEffect(() => clearServiceOrderDraft, [])

  const goToStep = (index: number) => {
    flushSync(() => setStep(index))
    focusElement(`${sectionIds[index]}-title`)
  }

  const focusIdentificationField = (field: IdentificationField) => {
    flushSync(() => setStep(0))
    focusElement(identificationFieldId(field))
  }

  const focusServiceField = (field: ServiceField) => {
    flushSync(() => setStep(1))
    focusElement(serviceFieldId(field))
  }

  const handleContinue = () => {
    if (step === 0) {
      const invalidField = identification.validateFields(identificationFields) ?? (equipmentInUse ? "equipmentId" : undefined)
      if (invalidField) focusElement(identificationFieldId(invalidField))
      else goToStep(1)
      return
    }
    const invalidField = service.validateFields(serviceFields)
    if (invalidField) focusElement(serviceFieldId(invalidField))
    else goToStep(REVIEW_STEP)
  }

  const showSubmitError = (error: ApiError) => {
    const message = submitErrorMessage(error)
    if (error instanceof ValidationError) {
      identification.setFieldErrors(mapApiFieldErrors(error.fields, identificationApiFields, API_FIELD_ERROR))
      service.setFieldErrors(mapApiFieldErrors(error.fields, serviceApiFields, API_FIELD_ERROR))
    }
    // Na criação, os conflitos (409) alcançáveis são o código informado já estar em uso (identificado pela API) ou o
    // equipamento já ter uma OS em andamento. O erro fica no campo e some quando ele é alterado.
    if (error instanceof ConflictError) {
      const conflict = mapConflictFieldError(error, identificationApiFields, message)
      identification.setFieldErrors(Object.keys(conflict).length > 0 ? conflict : { equipmentId: message })
    }
    setSubmitError(message)
    toast({
      variant: "error",
      title: "OS não criada",
      description: <>{message}<br />Os dados preenchidos foram mantidos para você corrigir e tentar novamente.</>,
    })
  }

  const create = async () => {
    if (submittingRef.current) return

    const invalidIdentification = identification.validateFields(identificationFields) ?? (equipmentInUse ? "equipmentId" : undefined)
    if (invalidIdentification) {
      focusIdentificationField(invalidIdentification)
      return
    }
    const invalidService = service.validateFields(serviceFields)
    if (invalidService) {
      focusServiceField(invalidService)
      return
    }

    const payload = toCreateServiceOrderPayload(identification.values, service.values, suggestedCode)
    if (!payload) {
      focusServiceField("kind")
      return
    }
    if (activeEntry && entryTotal(activeEntry) > servicesTotal) {
      focusElement(`${ENTRY_SECTION_ID}-title`)
      return
    }
    if (activeEntry) payload.entrada = toPaymentRequestBody(activeEntry)

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    try {
      const created = await createServiceOrder(payload)
      toast({
        variant: "success",
        title: "OS criada com sucesso",
        description: <>A <strong className="font-semibold">{created.code}</strong> foi registrada e já está disponível para consulta.</>,
      })
      navigate(`/ordens-de-servico/${encodeURIComponent(created.id)}`)
    } catch (error) {
      submittingRef.current = false
      setSubmitting(false)
      showSubmitError(toApiError(error))
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (step < REVIEW_STEP) handleContinue()
    else void create()
  }

  const busy = submitting

  return (
    <>
      <form aria-busy={busy} aria-labelledby="new-service-order-title" className={cn(formCardClasses, "min-[1280px]:min-h-[22rem]")} noValidate onSubmit={handleSubmit}>
        <StepProgress current={step} label="Progresso da abertura da OS" steps={stepLabels} />

        {step < REVIEW_STEP ? (
          <div className={cn(formFieldsPanelClasses, stepScrollClasses, "gap-6")} key={step}>
            {step === 0 ? (
              <ServiceOrderIdentificationFields
                form={identification}
                lookups={lookups}
                onCodeChange={() => { codeEditedRef.current = true }}
                onQuickCreate={setQuickCreate}
                openOrder={equipmentOpenOrder}
                suggestedCode={suggestedCode}
              />
            ) : (
              <>
                <ServiceOrderServiceFields form={service} lookups={lookups} onQuickCreate={setQuickCreate} />
                {entryAvailable && <ServiceOrderEntrySection entry={entry} onChange={setEntry} orderTotal={servicesTotal} />}
              </>
            )}
          </div>
        ) : (
          <div className={cn(stepScrollClasses, "min-w-0 min-[1280px]:pr-2")}>
            <FormSection className="gap-4 min-[768px]:gap-6" id={sectionIds[REVIEW_STEP]} title="Revisão">
              <ServiceOrderReview
                disabled={busy}
                identification={identification.values}
                lookups={lookups}
                onEdit={setEditingStep}
                onRemoveService={(removed) => service.setValue("serviceIds", service.values.serviceIds.filter((id) => id !== removed.id))}
                service={service.values}
                servicesError={service.visibleError("serviceIds")}
              />
              {entryAvailable && <ServiceOrderEntrySection disabled={busy} entry={entry} onChange={setEntry} orderTotal={servicesTotal} />}
            </FormSection>
          </div>
        )}

        {step === REVIEW_STEP && submitError && (
          <p className="m-0 flex items-start gap-2 rounded-lg bg-light-danger px-4 py-3 text-sm leading-5 text-danger-primary" role="alert">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 flex-none" strokeWidth={2} />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <strong className="font-semibold">A OS não foi criada.</strong> {submitError}
            </span>
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {step === 0 ? (
            <Link className={secondaryActionClasses} to="/ordens-de-servico">
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </Link>
          ) : (
            <button className={secondaryActionClasses} disabled={busy} onClick={() => goToStep(step - 1)} type="button">
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </button>
          )}

          {step < REVIEW_STEP ? (
            <button className={primaryActionClasses} type="submit">
              Continuar
              <ArrowRight aria-hidden="true" size={18} />
            </button>
          ) : (
            <button aria-disabled={busy || undefined} className={primaryActionClasses} type="submit">
              {busy ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
                  Criando OS…
                </>
              ) : (
                <>
                  <Plus aria-hidden="true" size={18} />
                  Criar OS
                </>
              )}
            </button>
          )}
        </div>
        <p aria-live="polite" className="sr-only">{busy ? "Criando a ordem de serviço…" : ""}</p>
      </form>

      <ServiceOrderEditDialog
        identification={identification.values}
        lookups={lookups}
        onClose={() => setEditingStep(null)}
        onQuickCreate={setQuickCreate}
        onSaveIdentification={(values) => {
          identification.setValues(values)
          setEditingStep(null)
        }}
        onSaveService={(values) => {
          service.setValues(values)
          setEditingStep(null)
        }}
        service={service.values}
        step={editingStep}
      />

      <ServiceOrderQuickCreate lookups={lookups} onClose={() => setQuickCreate(null)} request={quickCreate} />

      <DiscardChangesDialog
        onDiscard={() => leaveBlocker.proceed?.()}
        onKeepEditing={() => leaveBlocker.reset?.()}
        open={leaveBlocker.state === "blocked"}
      />
    </>
  )
}
