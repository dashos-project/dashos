import { Plus } from "lucide-react"
import { useState, type ChangeEvent } from "react"
import type { ServiceOrderLookups } from "../../hooks/useServiceOrderLookups"
import type { useZodForm } from "../../hooks/useZodForm"
import type { Service } from "../../types/service"
import { quickCreateButtonClasses } from "../ui/form-actions"
import { DateField, FormSection, SelectField, TextareaField } from "../ui/form-field"
import { selectedServices, selectedServicesTotal, serviceFieldId } from "./service-order-fields"
import { todayIsoDate } from "../../utils/iso-date"
import type { ServiceValues } from "./service-order-form-schema"
import type { RequestQuickCreate } from "./ServiceOrderQuickCreate"
import { SelectedServicesList } from "./SelectedServicesList"
import { ServiceOrderKindCards } from "./ServiceOrderKindCards"

export type ServiceForm = ReturnType<typeof useZodForm<ServiceValues>>

const NO_TECHNICIAN = "__none__"

const textareaClasses = "min-h-[104px]"

interface ServiceOrderServiceFieldsProps {
  form: ServiceForm
  lookups: ServiceOrderLookups
  onQuickCreate: RequestQuickCreate
  disabled?: boolean
}

export function ServiceOrderServiceFields({ form, lookups, onQuickCreate, disabled = false }: ServiceOrderServiceFieldsProps) {
  const [serviceNotice, setServiceNotice] = useState("")
  const { serviceIds, technicianId } = form.values
  const chosen = selectedServices(serviceIds, lookups.services)
  const serviceOptions = lookups.services
    .filter((service) => !serviceIds.includes(service.id))
    .map((service) => ({ value: String(service.id), label: service.name }))

  const technicianOptions = [
    ...(technicianId ? [{ value: NO_TECHNICIAN, label: "Sem técnico responsável" }] : []),
    ...lookups.technicians.map((user) => ({ value: user.id, label: user.name })),
  ]

  const addService = (service: Service) => {
    if (serviceIds.includes(service.id)) {
      setServiceNotice(`O serviço “${service.name}” já foi adicionado.`)
      return
    }
    // sem preço base a API exige o valor do item, e este formulário não define valores
    if (service.basePrice === null) {
      setServiceNotice(`O serviço “${service.name}” não tem preço base cadastrado. Defina o valor na tela de Serviços para adicioná-lo.`)
      return
    }
    setServiceNotice("")
    form.setValue("serviceIds", [...serviceIds, service.id])
  }

  const removeService = (service: Service) => {
    setServiceNotice("")
    form.setValue("serviceIds", serviceIds.filter((id) => id !== service.id))
    document.getElementById(serviceFieldId("serviceIds"))?.focus()
  }

  const requestService = (initialName: string) => onQuickCreate({
    kind: "service",
    initialName,
    returnFocusTo: serviceFieldId("serviceIds"),
    onCreated: addService,
  })

  const requestTechnician = () => onQuickCreate({
    kind: "technician",
    returnFocusTo: serviceFieldId("technicianId"),
    onCreated: (user) => {
      if (user.active) form.setValue("technicianId", user.id)
    },
  })

  const textBind = (field: "problem" | "notes") => ({
    id: serviceFieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    disabled,
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLTextAreaElement>) => form.setValue(field, event.target.value),
  })

  const withoutBudget = form.values.kind === "Serviço"

  const problemField = (
    <TextareaField
      {...textBind("problem")}
      controlClassName={textareaClasses}
      label="Descrição do problema"
      maxLength={5000}
      placeholder="Digite o relato do problema"
      required
      rows={4}
    />
  )

  return (
    <FormSection className="gap-6 [@media(min-width:1280px)_and_(max-height:999px)]:gap-5" id="service-order-service" title="Serviço">
      <ServiceOrderKindCards
        disabled={disabled}
        error={form.visibleError("kind")}
        id={serviceFieldId("kind")}
        onValueChange={(kind) => {
          form.setValue("kind", kind)
          form.validateFields(["kind"])
        }}
        value={form.values.kind}
      />

      {withoutBudget && problemField}

      {withoutBudget && (
        <div className="flex min-w-0 flex-col gap-4">
          <SelectField
            action={(
              <button
                aria-label="Cadastrar novo serviço"
                className={quickCreateButtonClasses}
                disabled={disabled}
                onClick={() => requestService("")}
                title="Cadastrar novo serviço"
                type="button"
              >
                <Plus aria-hidden="true" size={18} strokeWidth={2} />
              </button>
            )}
            create={{ noun: "serviço", onCreate: requestService }}
            disabled={disabled}
            error={serviceNotice || form.visibleError("serviceIds")}
            id={serviceFieldId("serviceIds")}
            label="Serviço"
            loading={lookups.loading}
            name="serviceIds"
            onBlur={() => form.blur("serviceIds")}
            onValueChange={(value) => {
              const service = lookups.services.find((item) => String(item.id) === value)
              if (service) addService(service)
            }}
            options={serviceOptions}
            placeholder={chosen.length > 0 ? "Adicionar outro serviço" : "Selecione o serviço"}
            required
            searchPlaceholder="Buscar serviço"
            value=""
          />
          {chosen.length > 0 && (
            <SelectedServicesList
              label="Serviços adicionados"
              onRemove={disabled ? undefined : removeService}
              price={(item) => item.basePrice}
              services={chosen}
              total={{ label: "Total de serviços", value: selectedServicesTotal(chosen) }}
            />
          )}
        </div>
      )}

      <div className="grid min-w-0 gap-x-6 gap-y-4 @min-[560px]/fields:grid-cols-[minmax(180px,224px)_minmax(0,1fr)]">
        <DateField
          disabled={disabled}
          error={form.visibleError("deadline")}
          id={serviceFieldId("deadline")}
          label="Prazo de entrega"
          min={todayIsoDate()}
          name="deadline"
          onBlur={() => form.blur("deadline")}
          onValueChange={(value) => form.setValue("deadline", value)}
          required
          value={form.values.deadline}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <SelectField
            action={lookups.canManageTechnicians && (
              <button
                aria-label="Cadastrar novo técnico"
                className={quickCreateButtonClasses}
                disabled={disabled}
                onClick={requestTechnician}
                title="Cadastrar novo técnico"
                type="button"
              >
                <Plus aria-hidden="true" size={18} strokeWidth={2} />
              </button>
            )}
            disabled={disabled || !lookups.canManageTechnicians}
            error={form.visibleError("technicianId")}
            id={serviceFieldId("technicianId")}
            label="Técnico (opcional)"
            loading={lookups.loading}
            name="technicianId"
            onBlur={() => form.blur("technicianId")}
            onValueChange={(value) => form.setValue("technicianId", value === NO_TECHNICIAN ? "" : value)}
            options={technicianOptions}
            placeholder="Selecione o técnico responsável"
            searchPlaceholder="Buscar técnico"
            value={technicianId}
          />
          {!lookups.canManageTechnicians && (
            <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge">
              Somente administradores podem consultar e cadastrar técnicos. A OS pode ser aberta sem técnico responsável.
            </p>
          )}
        </div>
      </div>

      {!withoutBudget && problemField}

      <TextareaField
        {...textBind("notes")}
        controlClassName={textareaClasses}
        label="Observações internas (opcional)"
        maxLength={5000}
        placeholder="Digite observações internas"
        rows={4}
      />
    </FormSection>
  )
}
