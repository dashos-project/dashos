import { useEffect, useState } from "react"
import { listClients } from "../services/clients-api"
import { listEquipments } from "../services/equipment-api"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import type { Client } from "../types/client"
import type { Equipment } from "../types/equipment"

interface ClientEquipmentOptions {
  clients: Client[]
  equipments: Equipment[]
  loading: boolean
  error: string | null
}

// clientes e equipamentos ativos para a troca na edição da OS; só consulta a API quando a troca é permitida
export function useClientEquipmentOptions(enabled: boolean) {
  const [state, setState] = useState<ClientEquipmentOptions>({ clients: [], equipments: [], loading: true, error: null })

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    Promise.all([listClients(controller.signal), listEquipments(controller.signal)])
      .then(([clients, equipments]) => setState({
        clients: clients.filter((client) => client.active).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
        equipments: equipments.filter((item) => item.active),
        loading: false,
        error: null,
      }))
      .catch((error: unknown) => {
        if (toApiError(error) instanceof RequestCanceledError) return
        setState({ clients: [], equipments: [], loading: false, error: "Não foi possível carregar clientes e equipamentos." })
      })
    return () => controller.abort()
  }, [enabled])

  return state
}
