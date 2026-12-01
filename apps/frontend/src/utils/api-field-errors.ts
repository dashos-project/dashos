import type { ConflictError } from "../services/http/errors/api-errors"

// Aponta a duplicidade no campo do formulário correspondente ao `field` da API, com a mensagem enviada por ela.
// Sem campo identificado (ou sem correspondência no formulário), devolve vazio para o tratamento geral.
export function mapConflictFieldError<ApiField extends string, FormField extends string>(
  error: ConflictError,
  fieldMap: Readonly<Record<ApiField, FormField>>,
  fallbackMessage: string,
): Partial<Record<FormField, string>> {
  if (!error.duplicateField) return {}
  return mapApiFieldErrors([error.duplicateField], fieldMap, error.serverMessage ?? fallbackMessage)
}

export function mapApiFieldErrors<ApiField extends string, FormField extends string>(
  apiFields: readonly string[],
  fieldMap: Readonly<Record<ApiField, FormField>>,
  message: string,
) {
  const isMappedField = (field: string): field is ApiField => Object.hasOwn(fieldMap, field)
  const errors: Partial<Record<FormField, string>> = {}

  for (const field of apiFields) {
    if (isMappedField(field)) errors[fieldMap[field]] = message
  }
  return errors
}
