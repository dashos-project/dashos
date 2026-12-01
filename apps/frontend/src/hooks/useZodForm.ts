import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { z } from "zod"

type FormValues = Record<string, unknown>
type FormField<Values extends FormValues> = Extract<keyof Values, string>
type FormErrors<Field extends string> = Partial<Record<Field, string>>

const TYPING_PAUSE_MS = 700

function isFormField<Values extends FormValues>(values: Values, key: PropertyKey | undefined): key is FormField<Values> {
  return typeof key === "string" && Object.hasOwn(values, key)
}

function sameValue(a: unknown, b: unknown) {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, index) => Object.is(item, b[index]))
  return Object.is(a, b)
}

function collectErrors<Values extends FormValues>(schema: z.ZodType, values: Values) {
  const result = schema.safeParse(values)
  const errors: FormErrors<FormField<Values>> = {}
  if (result.success) return errors

  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (isFormField(values, field)) errors[field] ??= issue.message
  }
  return errors
}

// `startValues` permite retomar um preenchimento salvo sem perder `initialValues` como referência de alteração
export function useZodForm<Values extends FormValues>(schema: z.ZodType, initialValues: Values, startValues?: Values) {
  type Field = FormField<Values>

  const [values, setStateValues] = useState(startValues ?? initialValues)
  const [revealed, setRevealed] = useState<Partial<Record<Field, boolean>>>({})
  const [serverErrors, setServerErrors] = useState<FormErrors<Field>>({})
  const timers = useRef(new Map<Field, number>())

  const errors = useMemo(() => collectErrors(schema, values), [schema, values])
  const isDirty = useMemo(
    () => Object.keys(initialValues).some((key) => !sameValue(values[key], initialValues[key])),
    [initialValues, values],
  )

  const clearTimer = useCallback((field: Field) => {
    window.clearTimeout(timers.current.get(field))
    timers.current.delete(field)
  }, [])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const reveal = useCallback((fields: Field[]) => {
    fields.forEach(clearTimer)
    setRevealed((current) => {
      if (fields.every((field) => current[field])) return current
      const next = { ...current }
      fields.forEach((field) => { next[field] = true })
      return next
    })
  }, [clearTimer])

  const setValue = useCallback(<F extends Field>(field: F, value: Values[F]) => {
    setStateValues((current) => ({ ...current, [field]: value }))
    setServerErrors((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    clearTimer(field)
    timers.current.set(field, window.setTimeout(() => reveal([field]), TYPING_PAUSE_MS))
  }, [clearTimer, reveal])

  const blur = useCallback((field: Field) => {
    if (values[field] !== initialValues[field]) reveal([field])
  }, [initialValues, reveal, values])

  const validateFields = useCallback((fields: Field[]) => {
    reveal(fields)
    return fields.find((field) => errors[field] || serverErrors[field])
  }, [errors, reveal, serverErrors])

  const setFieldErrors = useCallback((fieldErrors: FormErrors<Field>) => {
    setServerErrors(fieldErrors)
  }, [])

  const setValues = useCallback((next: Values) => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.clear()
    setStateValues(next)
    setServerErrors({})
  }, [])

  const reset = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.clear()
    setStateValues(initialValues)
    setRevealed({})
    setServerErrors({})
  }, [initialValues])

  const visibleError = useCallback(
    (field: Field) => serverErrors[field] ?? (revealed[field] ? errors[field] : undefined),
    [errors, revealed, serverErrors],
  )

  return { values, isDirty, setValue, setValues, blur, validateFields, visibleError, setFieldErrors, reset }
}
