interface ApiErrorOptions {
  status?: number | null
  serverMessage?: string | null
}

export abstract class ApiError extends Error {
  readonly title: string
  readonly status: number | null
  readonly serverMessage: string | null

  constructor(title: string, message: string, { status = null, serverMessage = null }: ApiErrorOptions = {}) {
    super(message)
    this.name = new.target.name
    this.title = title
    this.status = status
    this.serverMessage = serverMessage
  }
}

export class ConfigurationError extends ApiError {
  constructor() {
    super("API não configurada", "O endereço da API não foi configurado. Defina VITE_API_URL no ambiente.")
  }
}

export class MissingSessionError extends ApiError {
  constructor() {
    super("Sessão não iniciada", "Entre com seu e-mail e senha para continuar.")
  }
}

export class UnauthorizedError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Sessão expirada", "Sua sessão expirou ou foi encerrada. Entre novamente.", options)
  }
}

export class InvalidCredentialsError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Credenciais inválidas", "E-mail ou senha incorretos. Tente novamente.", options)
  }
}

export class ForbiddenError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Acesso negado", "Você não tem permissão para realizar esta ação.", options)
  }
}

export class PasswordChangeRequiredError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Troca de senha obrigatória", "Altere sua senha para continuar.", options)
  }
}

export class NotFoundError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Registro não encontrado", "O registro solicitado não existe ou foi removido.", options)
  }
}

// código estável enviado pela API quando um valor único já está em uso
export const DUPLICATE_RESOURCE_CODE = "DUPLICATE_RESOURCE"

export class ConflictError extends ApiError {
  // campo da API responsável pela duplicidade; null quando a resposta não identifica o campo
  readonly duplicateField: string | null

  constructor(options?: ApiErrorOptions & { duplicateField?: string | null }) {
    super("Conflito de dados", "Já existe um registro com esses dados ou ele está em uso.", options)
    this.duplicateField = options?.duplicateField ?? null
  }
}

export class ValidationError extends ApiError {
  readonly fields: readonly string[]

  constructor(fields: readonly string[], options?: ApiErrorOptions) {
    super("Dados inválidos", "A API não aceitou alguns dados. Revise os campos destacados.", options)
    this.fields = fields
  }
}

export class RuleViolationError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Operação não permitida", options?.serverMessage ?? "A API não permitiu esta operação.", options)
  }
}

export class RateLimitError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Limite de tentativas atingido", "Muitas tentativas em pouco tempo. Aguarde alguns minutos antes de tentar novamente.", options)
  }
}

export class ServerError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Erro no servidor", "A API encontrou um erro inesperado. Tente novamente em instantes.", options)
  }
}

export class NetworkError extends ApiError {
  constructor() {
    super("Sem conexão com a API", "Não foi possível conectar à API. Verifique sua conexão e tente novamente.")
  }
}

export class TimeoutError extends ApiError {
  constructor() {
    super("Tempo de resposta esgotado", "A API demorou demais para responder. Tente novamente.")
  }
}

export class UnexpectedResponseError extends ApiError {
  constructor(options?: ApiErrorOptions) {
    super("Resposta inesperada", "A API retornou uma resposta em um formato inesperado.", options)
  }
}

export class RequestCanceledError extends ApiError {
  constructor() {
    super("Requisição cancelada", "A requisição foi cancelada antes de terminar.")
  }
}
