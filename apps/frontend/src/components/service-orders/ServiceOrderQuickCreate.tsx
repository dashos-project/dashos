import { useState } from "react"
import { useDiscardGuard } from "../../hooks/useDiscardGuard"
import type { ServiceOrderLookups } from "../../hooks/useServiceOrderLookups"
import type { Client } from "../../types/client"
import type { Equipment } from "../../types/equipment"
import type { Service } from "../../types/service"
import type { User } from "../../types/user"
import { NewClientForm } from "../clients/NewClientForm"
import { DiscardChangesDialog } from "../DiscardChangesDialog"
import { EditRecordDialog } from "../EditRecordDialog"
import { NewEquipmentForm } from "../equipment/NewEquipmentForm"
import { NewServiceForm } from "../services/NewServiceForm"
import { NewUserForm } from "../users/NewUserForm"
import { TemporaryPasswordDialog } from "../users/TemporaryPasswordDialog"

interface QuickCreateBase {
  returnFocusTo: string
}

export type QuickCreateRequest = QuickCreateBase & (
  | { kind: "client", initialName: string, onCreated: (client: Client) => void }
  | { kind: "equipment", client: { id: string, name: string }, onCreated: (item: Equipment) => void }
  | { kind: "service", initialName: string, onCreated: (service: Service) => void }
  | { kind: "technician", onCreated: (user: User) => void }
)

export type RequestQuickCreate = (request: QuickCreateRequest) => void

const titles = {
  client: "Novo cliente",
  equipment: "Novo equipamento",
  service: "Novo serviço",
  technician: "Novo técnico",
} satisfies Record<QuickCreateRequest["kind"], string>

const titleIds = {
  client: "quick-client-title",
  equipment: "quick-equipment-title",
  service: "quick-service-title",
  technician: "quick-user-title",
} satisfies Record<QuickCreateRequest["kind"], string>

interface ServiceOrderQuickCreateProps {
  request: QuickCreateRequest | null
  lookups: ServiceOrderLookups
  onClose: () => void
}

// cadastros diretos reaproveitando os formulários de cada módulo; o registro criado entra nas listas e é selecionado
export function ServiceOrderQuickCreate({ request, lookups, onClose }: ServiceOrderQuickCreateProps) {
  const [credentials, setCredentials] = useState<{ name: string, email: string, password: string } | null>(null)
  const [dirty, setDirty] = useState(false)
  const { guard, dialogProps } = useDiscardGuard(dirty)
  const requestClose = () => guard(onClose)

  const renderForm = (current: QuickCreateRequest) => {
    switch (current.kind) {
      case "client":
        return (
          <NewClientForm
            quickCreate={{
              initialName: current.initialName,
              onCancel: requestClose,
              onDirtyChange: setDirty,
              onCreated: (client) => {
                lookups.addClient(client)
                current.onCreated(client)
                onClose()
              },
            }}
          />
        )
      case "equipment":
        return (
          <NewEquipmentForm
            quickCreate={{
              client: current.client,
              onCancel: requestClose,
              onDirtyChange: setDirty,
              onCreated: (item) => {
                lookups.addEquipment(item)
                current.onCreated(item)
                onClose()
              },
            }}
          />
        )
      case "service":
        return (
          <NewServiceForm
            quickCreate={{
              initialName: current.initialName,
              onCancel: requestClose,
              onDirtyChange: setDirty,
              onCreated: (service) => {
                lookups.addService(service)
                current.onCreated(service)
                onClose()
              },
            }}
          />
        )
      case "technician":
        return (
          <NewUserForm
            quickCreate={{
              profile: "Técnico",
              onCancel: requestClose,
              onDirtyChange: setDirty,
              onCreated: (user, temporaryPassword) => {
                lookups.addTechnician(user)
                current.onCreated(user)
                onClose()
                setCredentials({ name: user.name, email: user.email, password: temporaryPassword })
              },
            }}
          />
        )
    }
  }

  return (
    <>
      <EditRecordDialog
        onClose={requestClose}
        open={request !== null}
        returnFocusTo={request?.returnFocusTo}
        title={request ? titles[request.kind] : ""}
        titleId={request ? titleIds[request.kind] : "quick-create-title"}
      >
        {request && renderForm(request)}
      </EditRecordDialog>
      <DiscardChangesDialog {...dialogProps} />
      <TemporaryPasswordDialog credentials={credentials} onClose={() => setCredentials(null)} />
    </>
  )
}
