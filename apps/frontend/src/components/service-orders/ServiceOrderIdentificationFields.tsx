import { NotebookText, Plus } from "lucide-react"
import { useState, type ChangeEvent } from "react"
import { equipmentInUseMessage, type EquipmentOpenOrder } from "../../hooks/useEquipmentOpenOrder"
import type { useZodForm } from "../../hooks/useZodForm"
import type { ServiceOrderLookups } from "../../hooks/useServiceOrderLookups"
import { CopyButton } from "../CopyButton"
import { EquipmentPhotoField } from "../equipment/EquipmentPhotoField"
import { quickCreateButtonClasses } from "../ui/form-actions"
import { FormSection, SelectField, SuggestedTextField, TextareaField } from "../ui/form-field"
import { equipmentLabel, identificationFieldId } from "./service-order-fields"
import { normalizedServiceOrderCode, SERVICE_ORDER_CODE_MAX_LENGTH, type IdentificationValues } from "./service-order-form-schema"
import type { RequestQuickCreate } from "./ServiceOrderQuickCreate"

export type IdentificationForm = ReturnType<typeof useZodForm<IdentificationValues>>

interface ServiceOrderIdentificationFieldsProps {
  form: IdentificationForm
  lookups: ServiceOrderLookups
  onQuickCreate: RequestQuickCreate
  // OS em andamento do equipamento selecionado, consultada por quem controla o envio do formulário
  openOrder: EquipmentOpenOrder
  onCodeChange?: (code: string) => void
  // código sugerido pela API ao abrir o formulário
  suggestedCode?: string
  disabled?: boolean
}

export function ServiceOrderIdentificationFields({ form, lookups, onQuickCreate, openOrder, onCodeChange, suggestedCode, disabled = false }: ServiceOrderIdentificationFieldsProps) {
  const [equipmentNotice, setEquipmentNotice] = useState("")
  const { clientId, equipmentId } = form.values
  const code = normalizedServiceOrderCode(form.values.code)
  const selectedClient = lookups.clients.find((client) => client.id === clientId)

  const clientOptions = lookups.clients.map((client) => ({ value: client.id, label: client.name }))
  const equipmentOptions = lookups.equipments
    .filter((item) => item.clientId === clientId)
    .map((item) => ({ value: item.id, label: equipmentLabel(item) }))

  const changeClient = (nextClientId: string) => {
    if (nextClientId === clientId) return
    form.setValue("clientId", nextClientId)
    const currentEquipment = lookups.equipments.find((item) => item.id === equipmentId)
    if (currentEquipment && currentEquipment.clientId !== nextClientId) {
      form.setValue("equipmentId", "")
      setEquipmentNotice("O equipamento anterior pertence a outro cliente. Selecione um equipamento deste cliente.")
    }
  }

  const changeEquipment = (nextEquipmentId: string) => {
    form.setValue("equipmentId", nextEquipmentId)
    setEquipmentNotice("")
  }

  // Cada situação do campo tem uma única mensagem. Campo vazio: o aviso da troca de cliente substitui o
  // "Selecione o equipamento." do schema. Equipamento com OS em andamento: o aviso antecipado substitui o erro 409
  // devolvido pela API na criação, que trata do mesmo conflito. Os dois somem quando outro equipamento é escolhido.
  const inUseMessage = equipmentInUseMessage(openOrder)
  const equipmentError = equipmentNotice || inUseMessage || form.visibleError("equipmentId")

  const requestClient = (initialName: string) => onQuickCreate({
    kind: "client",
    initialName,
    returnFocusTo: identificationFieldId("clientId"),
    onCreated: (client) => changeClient(client.id),
  })

  const requestEquipment = () => {
    if (!selectedClient) return
    onQuickCreate({
      kind: "equipment",
      client: { id: selectedClient.id, name: selectedClient.name },
      returnFocusTo: identificationFieldId("equipmentId"),
      onCreated: (item) => changeEquipment(item.id),
    })
  }

  return (
    <FormSection
      className="gap-6 [@media(min-width:1280px)_and_(max-height:999px)]:gap-5"
      id="service-order-identification"
      title="Identificação"
      titleAction={(
        <span className="inline-flex flex-none items-center gap-1">
          <span className="inline-flex items-center gap-1 rounded-md bg-light-gray-primary px-4 py-1.5 text-base leading-[normal] font-bold text-stratus-blue-primary tabular-nums">
            <NotebookText aria-hidden="true" size={16} />
            {code ?? "Nova OS"}
          </span>
          {code && <CopyButton label="Copiar código da OS" value={code} />}
        </span>
      )}
    >
      <div className="grid gap-x-6 gap-y-6 @min-[480px]/fields:grid-cols-[minmax(9.5rem,12rem)_minmax(0,1fr)] [@media(min-width:1280px)_and_(max-height:999px)]:gap-y-5">
        <SuggestedTextField
          autoCapitalize="characters"
          autoComplete="off"
          disabled={disabled}
          error={form.visibleError("code")}
          id={identificationFieldId("code")}
          inputMode="text"
          label="Código da OS"
          maxLength={SERVICE_ORDER_CODE_MAX_LENGTH}
          name="code"
          onBlur={() => form.blur("code")}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            form.setValue("code", event.target.value)
            onCodeChange?.(event.target.value)
          }}
          onRestoreSuggestion={(suggestion) => form.setValue("code", suggestion)}
          placeholder="OS-000001"
          required
          spellCheck={false}
          suggestion={suggestedCode}
          value={form.values.code}
        />

        <SelectField
          action={(
            <button
              aria-label="Cadastrar novo cliente"
              className={quickCreateButtonClasses}
              disabled={disabled}
              onClick={() => requestClient("")}
              title="Cadastrar novo cliente"
              type="button"
            >
              <Plus aria-hidden="true" size={18} strokeWidth={2} />
            </button>
          )}
          create={{ noun: "cliente", onCreate: requestClient }}
          disabled={disabled}
          error={form.visibleError("clientId")}
          id={identificationFieldId("clientId")}
          label="Cliente"
          loading={lookups.loading}
          name="clientId"
          onBlur={() => form.blur("clientId")}
          onValueChange={changeClient}
          options={clientOptions}
          placeholder="Selecione"
          required
          searchPlaceholder="Buscar cliente"
          value={clientId}
        />
      </div>

      <SelectField
        action={(
          <button
            aria-label="Cadastrar novo equipamento"
            className={quickCreateButtonClasses}
            disabled={disabled || !selectedClient}
            onClick={requestEquipment}
            title={selectedClient ? "Cadastrar novo equipamento" : "Selecione o cliente para cadastrar um equipamento"}
            type="button"
          >
            <Plus aria-hidden="true" size={18} strokeWidth={2} />
          </button>
        )}
        disabled={disabled || !clientId}
        error={equipmentError}
        id={identificationFieldId("equipmentId")}
        label="Equipamento"
        loading={lookups.loading}
        name="equipmentId"
        onBlur={() => form.blur("equipmentId")}
        onValueChange={changeEquipment}
        options={equipmentOptions}
        placeholder={clientId ? "Selecione" : "Selecione o cliente primeiro"}
        required
        searchPlaceholder="Buscar equipamento"
        value={equipmentId}
      />
      {/* a mensagem do campo não é anunciada sozinha; a troca automática do equipamento e o conflito encontrado
          depois da seleção precisam ser comunicados */}
      <p aria-live="polite" className="sr-only">{equipmentNotice || inUseMessage}</p>

      <TextareaField
        controlClassName="min-h-16"
        disabled={disabled}
        error={form.visibleError("accessories")}
        id={identificationFieldId("accessories")}
        label="Acessórios (opcional)"
        maxLength={500}
        name="accessories"
        onBlur={() => form.blur("accessories")}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => form.setValue("accessories", event.target.value)}
        placeholder="Ex.: capa; carregador; cabo..."
        rows={2}
        value={form.values.accessories}
      />

      <EquipmentPhotoField
        error={form.visibleError("photos")}
        files={form.values.photos}
        id={identificationFieldId("photos")}
        label="Foto do equipamento (opcional)"
        onChange={(photos) => {
          form.setValue("photos", photos)
          form.validateFields(["photos"])
        }}
      />
    </FormSection>
  )
}
