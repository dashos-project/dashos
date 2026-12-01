import type { Client, ClientPersonType } from "../types/client"
import { splitStreetLine } from "../utils/address"

export interface MockClient {
  id: string
  name: string
  personType: ClientPersonType
  document: string
  address: { street: string, district: string, city: string, state: string }
  primaryPhone: string
  secondaryPhone?: string
  email: string
  serviceOrderCount: number
}

export const clients: MockClient[] = [
  { id: "cli-001", name: "Marina Valença", personType: "PF", document: "566.289.815-41", address: { street: "Rua Harmonia, 327", district: "Vila Madalena", city: "São Paulo", state: "SP" }, primaryPhone: "(19) 98842-1736", email: "marina.valenca@example.com", serviceOrderCount: 1 },
  { id: "cli-002", name: "Horizonte Papelaria Ltda.", personType: "PJ", document: "05.199.841/0001-93", address: { street: "Rua dos Pinheiros, 684", district: "Pinheiros", city: "São Paulo", state: "SP" }, primaryPhone: "(15) 99716-4823", secondaryPhone: "(15) 3342-6810", email: "horizonte.papelaria@example.com", serviceOrderCount: 10 },
  { id: "cli-003", name: "Rafael Monteiro", personType: "PF", document: "645.190.692-11", address: { street: "Rua Itapeti, 215", district: "Vila Gomes Cardim", city: "São Paulo", state: "SP" }, primaryPhone: "(41) 99273-6184", email: "rafael.monteiro@example.com", serviceOrderCount: 4 },
  { id: "cli-004", name: "Lívia Azevedo", personType: "PF", document: "645.210.434-96", address: { street: "Rua Afonso Celso, 492", district: "Vila Mariana", city: "São Paulo", state: "SP" }, primaryPhone: "(31) 98461-2957", email: "livia.azevedo@example.com", serviceOrderCount: 2 },
  { id: "cli-005", name: "Lavanderia ESG Comércio Ltda.", personType: "PJ", document: "62.740.631/0001-02", address: { street: "Rua Itapura, 863", district: "Vila Gomes Cardim", city: "São Paulo", state: "SP" }, primaryPhone: "(81) 3246-7108", secondaryPhone: "(81) 99618-4325", email: "lavanderia.esg@example.com", serviceOrderCount: 3 },
  { id: "cli-006", name: "Caio Vasconcelos", personType: "PF", document: "064.490.028-83", address: { street: "Rua da Consolação, 1246", district: "Consolação", city: "São Paulo", state: "SP" }, primaryPhone: "(62) 99184-7623", email: "caio.vasconcelos@example.com", serviceOrderCount: 4 },
  { id: "cli-007", name: "Aurora Soluções Ltda.", personType: "PJ", document: "33.666.291/0001-00", address: { street: "Rua Oscar Freire, 718", district: "Jardim Paulista", city: "São Paulo", state: "SP" }, primaryPhone: "(47) 3432-6819", email: "aurora.solucoes@example.com", serviceOrderCount: 2 },
  { id: "cli-008", name: "Helena Duarte", personType: "PF", document: "254.765.943-37", address: { street: "Rua Clélia, 539", district: "Água Branca", city: "São Paulo", state: "SP" }, primaryPhone: "(51) 99526-1834", secondaryPhone: "(51) 98371-6428", email: "helena.duarte@example.com", serviceOrderCount: 1 },
  { id: "cli-009", name: "Vértice Serviços Ltda.", personType: "PJ", document: "87.271.119/0001-87", address: { street: "Rua Vergueiro, 1874", district: "Vila Mariana", city: "São Paulo", state: "SP" }, primaryPhone: "(71) 3348-2956", secondaryPhone: "(71) 99264-7138", email: "vertice.servicos@example.com", serviceOrderCount: 1 },
  { id: "cli-010", name: "Maria Aparecida dos Santos Albuquerque", personType: "PF", document: "318.904.562-70", address: { street: "Avenida Brigadeiro Faria Lima, 3477, Bloco B, Apto 142", district: "Itaim Bibi", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 99812-4470", secondaryPhone: "(11) 3078-5512", email: "maria.aparecida.albuquerque@example.com", serviceOrderCount: 6 },
  { id: "cli-011", name: "Carlos Mendes", personType: "PF", document: "720.415.388-09", address: { street: "Rua Augusta, 2150", district: "Cerqueira César", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 98234-1107", email: "carlos.mendes@example.com", serviceOrderCount: 0 },
  { id: "cli-012", name: "TecnoPrint Distribuidora de Suprimentos de Informática Eireli", personType: "PJ", document: "14.582.903/0001-56", address: { street: "Avenida Industrial, 1020", district: "Jardim Santo André", city: "Santo André", state: "SP" }, primaryPhone: "(11) 4427-9031", secondaryPhone: "(11) 99145-3826", email: "compras.ti@tecnoprintdistribuidora.example.com", serviceOrderCount: 27 },
  { id: "cli-013", name: "Bruna Oliveira", personType: "PF", document: "409.287.615-32", address: { street: "Rua Domingos de Morais, 870", district: "Vila Mariana", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 97520-6614", email: "bruna.oliveira@example.com", serviceOrderCount: 2 },
  { id: "cli-014", name: "Rafael Souza", personType: "PF", document: "552.018.743-91", address: { street: "Rua Teodoro Sampaio, 1340", district: "Pinheiros", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 99403-2875", email: "rafael.souza@example.com", serviceOrderCount: 1 },
  { id: "cli-015", name: "Clínica Bem Viver S/A", personType: "PJ", document: "48.305.716/0001-24", address: { street: "Avenida Paulista, 1578, Conj. 803", district: "Bela Vista", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 3285-4410", secondaryPhone: "(11) 3285-4411", email: "contato@clinicabemviver.example.com", serviceOrderCount: 8 },
  { id: "cli-016", name: "Larissa Prado", personType: "PF", document: "137.640.928-55", address: { street: "Rua Barão de Jaguara, 455", district: "Centro", city: "Campinas", state: "SP" }, primaryPhone: "(19) 99187-3046", email: "larissa.prado@example.com", serviceOrderCount: 0 },
  { id: "cli-017", name: "Thiago Martins", personType: "PF", document: "286.473.150-08", address: { street: "Rua XV de Novembro, 92", district: "Centro", city: "Curitiba", state: "PR" }, primaryPhone: "(41) 98810-5527", email: "thiago.martins@example.com", serviceOrderCount: 3 },
  { id: "cli-018", name: "Padaria Pão Dourado Ltda.", personType: "PJ", document: "09.874.512/0001-63", address: { street: "Rua Cardeal Arcoverde, 301", district: "Pinheiros", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 3812-6670", email: "financeiro@paodourado.example.com", serviceOrderCount: 5 },
  { id: "cli-019", name: "Patrícia Lima", personType: "PF", document: "903.251.476-14", address: { street: "Rua Bela Cintra, 1188", district: "Consolação", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 99654-0283", secondaryPhone: "(11) 3256-1904", email: "patricia.lima@example.com", serviceOrderCount: 1 },
  { id: "cli-020", name: "Gustavo Henrique Batista", personType: "PF", document: "471.836.209-67", address: { street: "Rua Professor Arthur Ramos, 96", district: "Jardim Paulistano", city: "São Paulo", state: "SP" }, primaryPhone: "(11) 98377-5149", email: "gustavo.batista@example.com", serviceOrderCount: 2 },
]

export const clientRecords: Client[] = clients.map((client) => {
  const { street, number, complement } = splitStreetLine(client.address.street)
  return {
    id: client.id,
    name: client.name,
    personType: client.personType,
    document: client.document,
    address: {
      ...client.address,
      street: client.address.street,
      logradouro: street || null,
      number: number || null,
      complement: complement || null,
      postalCode: null,
    },
    primaryPhone: client.primaryPhone,
    secondaryPhone: client.secondaryPhone ?? null,
    email: client.email,
    notes: null,
    active: true,
    serviceOrderCount: client.serviceOrderCount,
  }
})
