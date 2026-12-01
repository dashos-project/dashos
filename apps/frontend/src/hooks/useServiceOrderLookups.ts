import { useCallback, useEffect, useState } from "react"
import { listClients } from "../services/clients-api"
import { listEquipments } from "../services/equipment-api"
import { RequestCanceledError } from "../services/http/errors/api-errors"
import { toApiError } from "../services/http/errors/to-api-error"
import { listServices } from "../services/services-api"
import { listUsers } from "../services/users-api"
import type { Client } from "../types/client"
import type { Equipment } from "../types/equipment"
import type { Service } from "../types/service"
import type { User } from "../types/user"
import { useIsAdmin } from "./useSession"
import { useToast } from "./useToast"

function compareText(a: string, b: string) {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true })
}

function insertSorted<Item>(items: Item[], item: Item, label: (item: Item) => string) {
  return [...items, item].sort((a, b) => compareText(label(a), label(b)))
}

export function isAssignableTechnician(user: User) {
  return user.active && user.role === "Técnico"
}

// dados de apoio da abertura de OS; a lista de usuários só é acessível a administradores (GET /usuarios)
export function useServiceOrderLookups() {
  const { toast } = useToast()
  const canManageTechnicians = useIsAdmin()
  const [clients, setClients] = useState<Client[]>([])
  const [equipments, setEquipments] = useState<Equipment[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [technicians, setTechnicians] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function load() {
      try {
        const [clientsData, equipmentsData, servicesData, usersData] = await Promise.all([
          listClients(controller.signal),
          listEquipments(controller.signal),
          listServices(controller.signal),
          canManageTechnicians ? listUsers(controller.signal) : Promise.resolve([]),
        ])
        if (!active) return
        setClients(clientsData.filter((client) => client.active).sort((a, b) => compareText(a.name, b.name)))
        setEquipments(equipmentsData.filter((item) => item.active))
        setServices(servicesData.filter((service) => service.active).sort((a, b) => compareText(a.name, b.name)))
        setTechnicians(usersData.filter(isAssignableTechnician).sort((a, b) => compareText(a.name, b.name)))
      } catch (error) {
        const apiError = toApiError(error)
        if (active && !(apiError instanceof RequestCanceledError)) {
          toast({ variant: "error", title: "Cadastros não carregados", description: apiError.message })
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
      controller.abort()
    }
  }, [canManageTechnicians, toast])

  const addClient = useCallback((client: Client) => setClients((current) => insertSorted(current, client, (item) => item.name)), [])
  const addEquipment = useCallback((item: Equipment) => setEquipments((current) => [...current, item]), [])
  const addService = useCallback((service: Service) => setServices((current) => insertSorted(current, service, (item) => item.name)), [])
  const addTechnician = useCallback((user: User) => {
    if (isAssignableTechnician(user)) setTechnicians((current) => insertSorted(current, user, (item) => item.name))
  }, [])

  return {
    clients,
    equipments,
    services,
    technicians,
    loading,
    canManageTechnicians,
    addClient,
    addEquipment,
    addService,
    addTechnician,
  }
}

export type ServiceOrderLookups = ReturnType<typeof useServiceOrderLookups>
