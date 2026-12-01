import { isAxiosError, isCancel } from "axios"
import { z } from "zod"
import {
  ApiError,
  ConflictError,
  DUPLICATE_RESOURCE_CODE,
  ForbiddenError,
  InvalidCredentialsError,
  NetworkError,
  NotFoundError,
  PasswordChangeRequiredError,
  RateLimitError,
  RequestCanceledError,
  RuleViolationError,
  ServerError,
  TimeoutError,
  UnauthorizedError,
  UnexpectedResponseError,
  ValidationError,
} from "./api-errors"

// A API responde 401 tanto para token inválido quanto para perfil sem permissão e senha atual
// incorreta; só a mensagem diferencia os casos. O 403 sinaliza o token restrito do primeiro acesso.
const PERMISSION_DENIED_MESSAGE = "Permissão negada."
const WRONG_CURRENT_PASSWORD_MESSAGE = "Senha atual incorreta."
const INVALID_LOGIN_MESSAGE = "E-mail ou senha inválidos. Tente novamente."

// `code` e `field` só existem em alguns erros; um valor fora do formato é descartado sem invalidar o restante
const errorPayloadSchema = z.object({
  message: z.string().optional(),
  issues: z.record(z.string(), z.unknown()).optional(),
  code: z.string().optional().catch(undefined),
  field: z.string().trim().min(1).optional().catch(undefined),
})

const TIMEOUT_CODES = new Set(["ECONNABORTED", "ETIMEDOUT"])

// erros de domínio do sign-in e do sign-up chegam como texto puro, não como JSON
function readPayload(data: unknown) {
  if (typeof data === "string") return { message: data.trim() || undefined }
  const result = errorPayloadSchema.safeParse(data)
  return result.success ? result.data : {}
}

function fieldsFrom(issues: Record<string, unknown> = {}) {
  return Object.keys(issues).filter((field) => field !== "_errors")
}

function fromStatus(status: number, data: unknown): ApiError {
  const { message, issues, code, field } = readPayload(data)
  const options = { status, serverMessage: message ?? null }

  if (status === 400) return new ValidationError(fieldsFrom(issues), options)
  if (status === 401) {
    if (message === PERMISSION_DENIED_MESSAGE) return new ForbiddenError(options)
    if (message === WRONG_CURRENT_PASSWORD_MESSAGE || message === INVALID_LOGIN_MESSAGE) return new InvalidCredentialsError(options)
    return new UnauthorizedError(options)
  }
  if (status === 403) return new PasswordChangeRequiredError(options)
  if (status === 404) return new NotFoundError(options)
  if (status === 409) return new ConflictError({ ...options, duplicateField: code === DUPLICATE_RESOURCE_CODE ? field : null })
  if (status === 422) return new RuleViolationError(options)
  if (status === 429) return new RateLimitError(options)
  if (status >= 500) return new ServerError(options)
  return new UnexpectedResponseError(options)
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isCancel(error)) return new RequestCanceledError()
  if (!isAxiosError(error)) return new UnexpectedResponseError()
  if (error.response) return fromStatus(error.response.status, error.response.data)
  if (error.code && TIMEOUT_CODES.has(error.code)) return new TimeoutError()
  return new NetworkError()
}
