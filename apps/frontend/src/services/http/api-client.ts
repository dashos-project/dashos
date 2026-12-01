import axios, { type AxiosInstance } from "axios"
import { z } from "zod"
import { endSession, getSessionToken } from "../auth/session"
import { ConfigurationError, MissingSessionError, UnauthorizedError, UnexpectedResponseError } from "./errors/api-errors"
import { toApiError } from "./errors/to-api-error"

const API_BASE_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") ?? ""
const REQUEST_TIMEOUT_MS = 60_000
const MAX_PAGE_SIZE = 100

function createClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    allowAbsoluteUrls: false,
    timeout: REQUEST_TIMEOUT_MS,
    headers: { Accept: "application/json" },
  })

  client.interceptors.request.use((config) => {
    if (!API_BASE_URL) throw new ConfigurationError()
    return config
  })

  return client
}

const publicClient = createClient()
publicClient.interceptors.response.use(undefined, (error: unknown) => Promise.reject(toApiError(error)))

const apiClient = createClient()

apiClient.interceptors.request.use((config) => {
  if (config.headers.has("Authorization")) return config
  const token = getSessionToken()
  if (!token) throw new MissingSessionError()
  config.headers.set("Authorization", `Bearer ${token}`)
  return config
})

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  const apiError = toApiError(error)
  const token = getSessionToken()

  if (apiError instanceof UnauthorizedError && token && axios.isAxiosError(error) && error.config?.headers.get("Authorization") === `Bearer ${token}`) {
    endSession("expired")
  }
  return Promise.reject(apiError)
})

const pageSchema = z.object({
  itens: z.array(z.unknown()),
  total: z.number().int().nonnegative(),
  pagina: z.number().int().positive(),
  limite: z.number().int().positive(),
})

function parseBody<Schema extends z.ZodType>(schema: Schema, body: unknown, status: number): z.output<Schema> {
  const result = schema.safeParse(body)
  if (!result.success) throw new UnexpectedResponseError({ status })
  return result.data
}

interface RequestOptions {
  signal?: AbortSignal
  token?: string
}

function authHeaders(token?: string) {
  return token ? { Authorization: `Bearer ${token}` } : undefined
}

export async function getResource<Schema extends z.ZodType>(path: string, schema: Schema, { signal, token }: RequestOptions = {}) {
  const response = await apiClient.get<unknown>(path, { signal, headers: authHeaders(token) })
  return parseBody(schema, response.data, response.status)
}

export async function getText(path: string) {
  const response = await apiClient.get<string>(path, { headers: { Accept: "text/html" }, responseType: "text" })
  return response.data
}

export async function postResource<Schema extends z.ZodType>(path: string, body: object, schema: Schema) {
  const response = await apiClient.post<unknown>(path, body)
  return parseBody(schema, response.data, response.status)
}

export async function patchResource<Schema extends z.ZodType>(path: string, body: object, schema: Schema) {
  const response = await apiClient.patch<unknown>(path, body)
  return parseBody(schema, response.data, response.status)
}

export async function deleteResource<Schema extends z.ZodType>(path: string, schema: Schema) {
  const response = await apiClient.delete<unknown>(path)
  return parseBody(schema, response.data, response.status)
}

export async function sendCommand(method: "post" | "patch" | "delete", path: string, body?: object) {
  await apiClient.request({ method, url: path, data: body })
}

export async function postPublic<Schema extends z.ZodType>(path: string, body: object, schema: Schema) {
  const response = await publicClient.post<unknown>(path, body)
  return parseBody(schema, response.data, response.status)
}

export async function getAllPages<Schema extends z.ZodType>(path: string, item: Schema, signal?: AbortSignal) {
  const items: z.output<Schema>[] = []
  let page = 1
  let total: number

  do {
    const response = await apiClient.get<unknown>(path, { params: { pagina: page, limite: MAX_PAGE_SIZE }, signal })
    const body = parseBody(pageSchema, response.data, response.status)
    if (body.itens.length === 0) break
    items.push(...body.itens.map((entry) => parseBody(item, entry, response.status)))
    total = body.total
    page += 1
  } while (items.length < total)

  return items
}
