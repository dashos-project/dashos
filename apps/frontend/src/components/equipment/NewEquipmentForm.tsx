import { ArrowLeft, LoaderCircle, Plus } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import type { RecordHighlightState } from "../../hooks/useRecordHighlight"
import { useReportDirty } from "../../hooks/useDiscardGuard"
import { useToast } from "../../hooks/useToast"
import { useZodForm } from "../../hooks/useZodForm"
import { cn } from "../../lib/utils"
import { listClients } from "../../services/clients-api"
import { createEquipment, createEquipmentType, getNextEquipmentTag, listEquipmentTypes, updateEquipment } from "../../services/equipment-api"
import { ConflictError, NotFoundError, RequestCanceledError, ValidationError, type ApiError } from "../../services/http/errors/api-errors"
import { toApiError } from "../../services/http/errors/to-api-error"
import type { Client } from "../../types/client"
import type { Equipment, EquipmentTypeItem } from "../../types/equipment"
import { mapApiFieldErrors, mapConflictFieldError } from "../../utils/api-field-errors"
import { EditRecordDialog } from "../EditRecordDialog"
import { NewClientForm } from "../clients/NewClientForm"
import { primaryActionClasses, quickCreateButtonClasses, secondaryActionClasses } from "../ui/form-actions"
import { FormSection, SelectField, SuggestedTextField, TextField } from "../ui/form-field"
import { formCardClasses, formDialogClasses, formDialogFieldsetClasses, formDialogScrollClasses, formFieldsPanelClasses, formScrollbarClasses } from "../ui/form-layout"
import { EquipmentPhotoField } from "./EquipmentPhotoField"
import {
  emptyEquipmentForm,
  equipmentApiFields,
  equipmentFormSchemaFor,
  toCreateEquipmentPayload,
  toEquipmentFormValues,
  toUpdateEquipmentPayload,
  type EquipmentFormField,
} from "./equipment-form-schema"

type EquipmentTextField = "name" | "serialOrImei" | "code" | "brand" | "model"

const allFields = ["name", "code", "serialOrImei", "clientId", "typeId", "brand", "model", "photos"] satisfies EquipmentFormField[]

const TYPE_NAME_MIN_LENGTH = 2
const TYPE_NAME_MAX_LENGTH = 100

const compactSectionClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-3"
const compactGridClasses = "[@media(min-width:1280px)_and_(max-height:999px)]:gap-y-4"

const fieldId = (field: EquipmentFormField) => `equipment-${field}`

const DUPLICATED_SERIAL_MESSAGE = "Já existe um equipamento cadastrado com este número de série ou IMEI."

function compareText(a: string, b: string) {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true })
}

function focusElement(id: string) {
  document.getElementById(id)?.focus()
}

function fieldErrorsFrom(error: ApiError): Partial<Record<EquipmentFormField, string>> {
  if (error instanceof ConflictError) {
    const conflict = mapConflictFieldError(error, equipmentApiFields, "Este valor já está em uso por outro equipamento.")
    // a duplicidade de série/IMEI ainda chega sem campo identificado
    return Object.keys(conflict).length > 0 ? conflict : { serialOrImei: DUPLICATED_SERIAL_MESSAGE }
  }
  if (error instanceof NotFoundError) {
    return { clientId: "Cliente ou tipo não encontrado na API." }
  }
  if (error instanceof ValidationError) {
    const fieldErrors = mapApiFieldErrors(error.fields, equipmentApiFields, "A API não aceitou este valor. Revise o campo.")
    if (Object.keys(fieldErrors).length > 0) return fieldErrors
  }
  return {}
}

interface NewEquipmentFormProps {
  editing?: {
    item: Equipment
    onSave: (item: Equipment) => void
    onCancel: () => void
  }
  quickCreate?: {
    client: { id: string, name: string }
    onCreated: (item: Equipment) => void
    onCancel: () => void
    onDirtyChange?: (dirty: boolean) => void
  }
}

export function NewEquipmentForm({ editing, quickCreate }: NewEquipmentFormProps) {
  const navigate = useNavigate()
  const inDialog = Boolean(editing || quickCreate)
  const editingItem = editing?.item
  const quickClientId = quickCreate?.client.id
  const [suggestedTag, setSuggestedTag] = useState<string>()
  const schema = useMemo(() => equipmentFormSchemaFor(editingItem?.code), [editingItem?.code])
  const initialValues = useMemo(() => {
    if (editingItem) return toEquipmentFormValues(editingItem)
    return { ...emptyEquipmentForm, clientId: quickClientId ?? "", code: suggestedTag ?? "" }
  }, [editingItem, quickClientId, suggestedTag])
  const form = useZodForm(schema, initialValues)
  const { setValue: setFormValue } = form
  const tagEditedRef = useRef(false)
  useReportDirty(form.isDirty, quickCreate?.onDirtyChange)
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [clients, setClients] = useState<Client[]>([])
  const [types, setTypes] = useState<EquipmentTypeItem[]>([])
  const [loadingLookups, setLoadingLookups] = useState(true)
  const [quickClientName, setQuickClientName] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function loadLookups() {
      try {
        const [clientsData, typesData] = await Promise.all([
          listClients(controller.signal),
          listEquipmentTypes(controller.signal),
        ])
        if (active) {
          setClients(clientsData.filter((c) => c.active))
          setTypes(typesData)
        }
      } catch (error) {
        const apiError = toApiError(error)
        if (active && !(apiError instanceof RequestCanceledError)) {
          toast({ variant: "error", title: "Falha ao carregar clientes e tipos", description: apiError.message })
        }
      } finally {
        if (active) setLoadingLookups(false)
      }
    }

    void loadLookups()
    return () => {
      active = false
      controller.abort()
    }
  }, [toast])

  useEffect(() => {
    if (editingItem) return
    const controller = new AbortController()
    getNextEquipmentTag(controller.signal)
      .then((tag) => {
        setSuggestedTag(tag)
        if (!tagEditedRef.current) setFormValue("code", tag)
      })
      .catch(() => {
        // sem sugestão o campo fica vazio e a API atribui a etiqueta ao criar
      })
    return () => controller.abort()
  }, [editingItem, setFormValue])

  const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }))
  if (quickCreate && !clientOptions.some((c) => c.value === quickCreate.client.id)) {
    clientOptions.push({ value: quickCreate.client.id, label: quickCreate.client.name })
  }
  const typeOptions = types.map((t) => ({ value: String(t.id), label: t.descricao }))

  // Se estiver editando e o tipo atual ou cliente atual não constarem na lista ativa, incluir como opção
  if (editing) {
    if (editing.item.clientId && !clientOptions.some((c) => c.value === editing.item.clientId)) {
      clientOptions.push({
        value: editing.item.clientId,
        label: editing.item.clientName || "Cliente atual",
      })
    }
    if (editing.item.typeId !== undefined && !typeOptions.some((t) => t.value === String(editing.item.typeId))) {
      typeOptions.push({
        value: String(editing.item.typeId),
        label: editing.item.type || "Tipo atual",
      })
    }
  }

  const bind = (field: EquipmentTextField) => ({
    id: fieldId(field),
    name: field,
    value: form.values[field],
    error: form.visibleError(field),
    autoComplete: "off",
    onBlur: () => form.blur(field),
    onChange: (event: ChangeEvent<HTMLInputElement>) => form.setValue(field, event.target.value),
  })

  const handlePhotosChange = (photos: File[]) => {
    form.setValue("photos", photos)
    form.validateFields(["photos"])
  }

  const createType = async (name: string) => {
    if (name.length < TYPE_NAME_MIN_LENGTH) throw new Error(`Use ao menos ${TYPE_NAME_MIN_LENGTH} caracteres no nome do tipo.`)
    if (name.length > TYPE_NAME_MAX_LENGTH) throw new Error(`Use no máximo ${TYPE_NAME_MAX_LENGTH} caracteres no nome do tipo.`)

    try {
      const created = await createEquipmentType(name)
      setTypes((current) => [...current, created].sort((a, b) => compareText(a.descricao, b.descricao)))
      form.setValue("typeId", String(created.id))
    } catch (error) {
      const apiError = toApiError(error)
      throw new Error(apiError instanceof ConflictError ? `Já existe um tipo chamado “${name}”.` : apiError.message, { cause: error })
    }
  }

  const closeQuickClient = () => setQuickClientName(null)

  const handleClientCreated = (client: Client) => {
    setClients((current) => [...current, client].sort((a, b) => compareText(a.name, b.name)))
    form.setValue("clientId", client.id)
    setQuickClientName(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // no cadastro rápido o formulário fica num portal dentro de outro formulário, e o submit propagaria pela árvore do React
    event.stopPropagation()
    if (submitting) return

    const invalidField = form.validateFields(allFields)
    if (invalidField) {
      focusElement(fieldId(invalidField))
      return
    }

    setSubmitting(true)

    try {
      if (editing) {
        const payload = toUpdateEquipmentPayload(editing.item, form.values)
        if (!payload) {
          editing.onCancel()
          return
        }

        const updated = await updateEquipment(editing.item.id, payload)
        toast({
          variant: "success",
          title: "Equipamento atualizado!",
          description: <>O equipamento <strong className="font-semibold">{updated.name}</strong> foi atualizado com sucesso.</>,
        })
        editing.onSave(updated)
        return
      }

      const payload = toCreateEquipmentPayload(form.values, suggestedTag)
      const created = await createEquipment(payload)
      toast({
        variant: "success",
        title: "Equipamento cadastrado!",
        description: <>O equipamento <strong className="font-semibold">{created.name}</strong> foi salvo com sucesso.</>,
      })
      if (quickCreate) {
        quickCreate.onCreated(created)
        return
      }
      navigate("/equipamentos", { state: { highlightId: created.id } satisfies RecordHighlightState })
    } catch (error) {
      const apiError = toApiError(error)
      const fieldErrors = fieldErrorsFrom(apiError)

      if (Object.keys(fieldErrors).length > 0) {
        form.setFieldErrors(fieldErrors)
        const firstField = allFields.find((field) => field in fieldErrors)
        if (firstField) focusElement(fieldId(firstField))
        return
      }

      toast({
        variant: "error",
        title: editing ? "Falha ao atualizar equipamento" : "Falha ao cadastrar equipamento",
        description: apiError.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <form
        aria-busy={submitting}
        aria-labelledby={editing ? "edit-equipment-title" : quickCreate ? "quick-equipment-title" : "new-equipment-title"}
        className={inDialog ? formDialogClasses : cn(formCardClasses, "min-[1280px]:min-h-[22rem]")}
        noValidate
        onSubmit={handleSubmit}
      >
        <fieldset className={cn("m-0 flex min-w-0 flex-col border-0 p-0 min-[1280px]:min-h-0", inDialog && formDialogFieldsetClasses)}>
          <legend className="sr-only">Dados do equipamento</legend>

          <div
            className={cn(
              formFieldsPanelClasses,
              formScrollbarClasses,
              "gap-6 min-[1280px]:min-h-0 min-[1280px]:overflow-y-auto min-[1280px]:overscroll-contain [@media(min-width:1280px)_and_(max-height:999px)]:gap-5",
              inDialog && formDialogScrollClasses,
            )}
          >
            <FormSection className={compactSectionClasses} id="equipment-identification" title="Identificação do equipamento">
              <div className={cn("flex flex-col gap-4", compactGridClasses)}>
                <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
                  <TextField
                    {...bind("name")}
                    label="Nome"
                    placeholder="Digite o nome do equipamento"
                    required
                  />
                  <SuggestedTextField
                    {...bind("code")}
                    onChange={(event) => {
                      tagEditedRef.current = true
                      form.setValue("code", event.target.value)
                    }}
                    onRestoreSuggestion={(suggestion) => form.setValue("code", suggestion)}
                    suggestion={editingItem ? undefined : suggestedTag}
                    autoCapitalize="characters"
                    label="Código de etiqueta"
                    maxLength={40}
                    placeholder="EQP-000001"
                    required
                    spellCheck={false}
                  />
                </div>
                <div className="grid gap-x-6 gap-y-4 @min-[480px]/fields:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] @min-[760px]/fields:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
                  <TextField
                    {...bind("serialOrImei")}
                    autoCapitalize="characters"
                    label="Nº de série/IMEI (opcional)"
                    maxLength={50}
                    placeholder="00000000000000-00"
                    spellCheck={false}
                  />
                  <SelectField
                    action={!inDialog && (
                      <button
                        aria-label="Cadastrar novo cliente"
                        className={quickCreateButtonClasses}
                        disabled={submitting}
                        onClick={() => setQuickClientName("")}
                        title="Cadastrar novo cliente"
                        type="button"
                      >
                        <Plus aria-hidden="true" size={18} strokeWidth={2} />
                      </button>
                    )}
                    create={inDialog ? undefined : { noun: "cliente", onCreate: setQuickClientName }}
                    disabled={inDialog || submitting}
                    error={form.visibleError("clientId")}
                    id={fieldId("clientId")}
                    label="Cliente"
                    loading={loadingLookups}
                    name="clientId"
                    onBlur={() => form.blur("clientId")}
                    onValueChange={(val) => form.setValue("clientId", val)}
                    options={clientOptions}
                    placeholder="Selecione o cliente"
                    required
                    searchPlaceholder="Buscar cliente"
                    value={form.values.clientId}
                  />
                </div>
              </div>
            </FormSection>

            <FormSection className={compactSectionClasses} id="equipment-details" title="Detalhes técnicos">
              <div className={cn("grid gap-6 @min-[480px]/fields:grid-cols-2", compactGridClasses)}>
                <SelectField
                  create={{ noun: "tipo", onCreate: createType }}
                  disabled={submitting}
                  error={form.visibleError("typeId")}
                  id={fieldId("typeId")}
                  label="Tipo"
                  loading={loadingLookups}
                  name="typeId"
                  onBlur={() => form.blur("typeId")}
                  onValueChange={(typeId) => form.setValue("typeId", typeId)}
                  options={typeOptions}
                  placeholder="Selecione"
                  required
                  searchPlaceholder="Buscar tipo"
                  value={form.values.typeId}
                />
                <TextField
                  {...bind("brand")}
                  label="Marca"
                  maxLength={80}
                  placeholder="Ex.: Samsung"
                  required
                />
                <TextField
                  {...bind("model")}
                  className="@min-[480px]/fields:col-span-2"
                  label="Modelo"
                  maxLength={100}
                  placeholder="Ex.: Galaxy S24"
                  required
                />
                <div className="min-w-0 @min-[480px]/fields:col-span-2">
                  <EquipmentPhotoField
                    error={form.visibleError("photos")}
                    files={form.values.photos}
                    id={fieldId("photos")}
                    label="Fotos do equipamento (opcional)"
                    onChange={handlePhotosChange}
                  />
                </div>
              </div>
            </FormSection>
          </div>
        </fieldset>

        <div className="flex items-center justify-between gap-3">
          {editing || quickCreate ? (
            <button className={secondaryActionClasses} disabled={submitting} onClick={(editing ?? quickCreate)?.onCancel} type="button">Cancelar</button>
          ) : (
            <Link className={secondaryActionClasses} to="/equipamentos">
              <ArrowLeft aria-hidden="true" size={18} />
              Voltar
            </Link>
          )}
          <button aria-disabled={submitting || undefined} className={primaryActionClasses} type="submit">
            {submitting ? (
              <>
                <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={18} />
                {editing ? "Salvando…" : "Criando…"}
              </>
            ) : editing ? "Salvar alterações" : "Criar"}
          </button>
        </div>
      </form>

      {!inDialog && (
        <EditRecordDialog
          onClose={closeQuickClient}
          open={quickClientName !== null}
          returnFocusTo={fieldId("clientId")}
          title="Novo cliente"
          titleId="quick-client-title"
        >
          {quickClientName !== null && (
            <NewClientForm quickCreate={{ initialName: quickClientName, onCreated: handleClientCreated, onCancel: closeQuickClient }} />
          )}
        </EditRecordDialog>
      )}
    </>
  )
}
